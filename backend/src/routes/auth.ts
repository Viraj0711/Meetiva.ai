import { Router, Request, Response } from 'express';
import { hashPassword, verifyPassword } from '../lib/password';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import z from 'zod';
import { google } from 'googleapis';
import { TeamInfo } from '../middleware/auth';
import {
  getGoogleOAuthClient,
  googleCalendarScopes,
  upsertGoogleTokens,
} from '../services/googleCalendar';
import { authenticate, AuthRequest } from '../middleware/auth';
import { authLimiter, apiLimiter, otpLimiter } from '../lib/rateLimiters';
import {
  validate,
  registerSchema,
  loginSchema,
  passwordResetSchema,
  passwordResetConfirmSchema,
  verifyOtpSchema,
  resendOtpSchema,
  changePasswordSchema,
  deleteAccountSchema,
  updateProfileSchema,
} from '../lib/validation';
import { asyncHandler } from '../lib/errors';
import { normalizeEmail, emailQueryFilter } from '../lib/email';
import {
  setResetToken,
  getResetToken,
  deleteResetToken,
  setOtp,
  verifyOtp,
  hasValidOtp,
  getOtpCooldown,
  getOtpFailedAttempts,
  incrementOtpFailedAttempts,
  clearOtpFailedAttempts,
  MAX_OTP_ATTEMPTS,
  getOtpResendCount,
  incrementOtpResendCount,
  clearOtpResendCount,
  MAX_OTP_RESENDS,
} from '../lib/redis';
import User from '../models/User';
import TeamMember from '../models/TeamMember';
import TeamInvitation from '../models/TeamInvitation';
import RefreshToken from '../models/RefreshToken';
import GoogleCalendarAuth from '../models/GoogleCalendarAuth';
import Organization from '../models/Organization';
import { createLogger } from '../lib/logger';
import { verificationOtp, passwordReset, passwordChanged } from '../lib/emailTemplates';


const log = createLogger('meetiva:auth');

const router = Router();

const OAUTH_STATE_COOKIE = 'google_oauth_state';
const OAUTH_UID_COOKIE = 'google_oauth_uid';
// Google Sign-In state cookie — separate from the Calendar OAuth cookies so
// the two flows can never collide.
const LOGIN_STATE_COOKIE = 'google_login_state';
const REFRESH_COOKIE = 'refresh_token';
const SESSION_COOKIE = 'session_exists';

const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_DAYS = 7;
const REFRESH_TOKEN_MAX_AGE = REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000; // 7 days in ms
const MAX_REFRESH_TOKENS_PER_USER = 5; // Multi-tab: keep up to N valid tokens per user

// Helper function to get user's teams
const getUserTeams = async (userId: string): Promise<TeamInfo[]> => {
  const teamMembers = await TeamMember.find({ userId: userId as any })
    .select('teamId role')
    .lean();

  return teamMembers.map(tm => ({
    teamId: tm.teamId.toString(),
    role: tm.role as TeamInfo['role']
  }));
};

/**
 * Create a short-lived access token (JWT).
 * This is returned in the response body and stored in-memory on the frontend.
 * It is NOT persisted to localStorage.
 */
const createAccessToken = async (userId: string, email: string): Promise<string> => {
  const [teams, user] = await Promise.all([
    getUserTeams(userId),
    User.findById(userId).select('orgRole organizationId tokenVersion').lean(),
  ]);

  return jwt.sign(
    {
      userId,
      email,
      teams,
      orgRole: user?.orgRole ?? null,
      organizationId: user?.organizationId?.toString() ?? null,
      tokenVersion: user?.tokenVersion ?? 0,
    },
    process.env.JWT_SECRET!,
    { expiresIn: ACCESS_TOKEN_EXPIRY }
  );
};

/**
 * Create a refresh token, store it in the database, and set it as an httpOnly
 * cookie. The cookie is NOT accessible via JavaScript — it mitigates token
 * theft from XSS and browser-inspect attacks.
 *
 * The refresh token is hashed (SHA-256) before storage for defense in depth.
 */
const hashToken = (token: string): string =>
  crypto.createHash('sha256').update(token).digest('hex');

const createAndSetRefreshToken = async (
  res: Response,
  userId: string
): Promise<void> => {
  // Generate a cryptographically random token
  const rawToken = crypto.randomBytes(40).toString('hex');
  const tokenHash = hashToken(rawToken);

  // Multi-tab safe: keep up to MAX_REFRESH_TOKENS_PER_USER tokens per user.
  // If at the limit, delete only the oldest token to make room.
  // This prevents a refresh on one tab from invalidating other open tabs.
  const tokenCount = await RefreshToken.countDocuments({ userId: userId as any });
  if (tokenCount >= MAX_REFRESH_TOKENS_PER_USER) {
    const oldestTokens = await RefreshToken.find({ userId: userId as any })
      .sort({ createdAt: 1 })
      .limit(tokenCount - MAX_REFRESH_TOKENS_PER_USER + 1)
      .select('_id')
      .lean();
    await RefreshToken.deleteMany({
      _id: { $in: oldestTokens.map((t) => t._id) },
    });
  }

  // Store the hashed token in the database
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_MAX_AGE);
  await RefreshToken.create({
    userId: userId as any,
    tokenHash,
    expiresAt,
  });

  // Set the raw token as an httpOnly cookie
  res.cookie(REFRESH_COOKIE, rawToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: REFRESH_TOKEN_MAX_AGE,
  });

  // Set a non-httpOnly flag cookie so the frontend can detect session presence
  // without making a 401-generating refresh call on every page load.
  res.cookie(SESSION_COOKIE, 'true', {
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: REFRESH_TOKEN_MAX_AGE,
  });
};

/**
 * Verify a refresh token from the cookie, look it up in the database,
 * and if valid, rotate it (delete old, create new).
 * Returns the userId on success, null on failure.
 */
const validateAndRotateRefreshToken = async (
  req: Request,
  res: Response
): Promise<string | null> => {
  const rawToken = req.cookies?.[REFRESH_COOKIE] as string | undefined;
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);

  const stored = await RefreshToken.findOne({ tokenHash })
    .select('userId expiresAt')
    .lean();

  if (!stored || stored.expiresAt < new Date()) {
    if (stored) {
      // Expired token — clean it up
      await RefreshToken.deleteOne({ tokenHash });
    }
    res.clearCookie(REFRESH_COOKIE, { path: '/' });
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    return null;
  }

  // ── Token rotation ─────────────────────────────────────────────────────
  // Keep the old token valid for a short grace window so a concurrent tab
  // whose refresh was already in flight doesn't get logged out; it expires
  // on its own shortly after.
  // shortcut: a stolen refresh token stays usable for 30s after rotation; upgrade to token-family reuse detection if refresh theft becomes a concern
  await RefreshToken.updateOne(
    { tokenHash },
    { $set: { expiresAt: new Date(Date.now() + 30_000) } }
  );
  await createAndSetRefreshToken(res, stored.userId.toString());

  return stored.userId.toString();
};

/**
 * Send auth response: access token in body + refresh token cookie + user data.
 */
const sendAuthResponse = async (
  res: Response,
  user: { _id: any; email: string; name: string; isVerified: boolean; createdAt: Date; updatedAt: Date; accountType?: string; orgRole?: string | null; organizationId?: any; forcePasswordChange?: boolean; hashedPassword?: string | null },
  statusCode = 200
): Promise<void> => {
  const userId = user._id.toString();
  const accessToken = await createAccessToken(userId, user.email);
  await createAndSetRefreshToken(res, userId);

  res.status(statusCode).json({
    token: accessToken,
    user: {
      id: userId,
      email: user.email,
      name: user.name,
      isVerified: user.isVerified,
      accountType: user.accountType ?? 'self',
      orgRole: user.orgRole ?? null,
      organizationId: user.organizationId?.toString() ?? null,
      forcePasswordChange: user.forcePasswordChange ?? false,
      hasPassword: Boolean(user.hashedPassword),
      hasEnterpriseProfile: (user as any).hasEnterpriseProfile ?? false,
      activeProfile: (user as any).activeProfile ?? 'self',
      subscriptionTier: (user as any).subscriptionTier ?? 'FREE',
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    },
  });
};

// ── Auth routes ────────────────────────────────────────────────────────────

// ── OTP generation helper ──────────────────────────────────────────────────
const generateOtp = (): string => crypto.randomInt(100000, 1000000).toString();

// ── SMTP email helper for verification OTP ─────────────────────────────────
const sendVerificationEmail = async (email: string, otp: string): Promise<void> => {
  const smtpHost = process.env.SMTP_HOST;
  const smtpUser = process.env.SMTP_USER;
  const smtpPassword = process.env.SMTP_PASSWORD;
  const emailFrom = process.env.EMAIL_FROM || smtpUser || 'noreply@meetiva.ai';

  if (smtpHost && smtpUser && smtpPassword) {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_PORT === '465',
      auth: {
        user: smtpUser,
        pass: smtpPassword,
      },
      family: 4, // Force IPv4 — IPv6 is unreachable in many container/cloud environments
      connectionTimeout: 10000,
      greetingTimeout: 5000,
      socketTimeout: 10000,
    } as Parameters<typeof nodemailer.createTransport>[0]);

    const emailContent = verificationOtp(otp);
    await Promise.race([
      transporter.sendMail({
        from: emailFrom,
        to: email,
        subject: emailContent.subject,
        text: emailContent.text,
        html: emailContent.html,
      }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Email send timeout')), 15000),
      ),
    ]);
  } else {
    console.log(`[DEV] Verification OTP for ${email}: ${otp}`);
  }
};

// ── Open registration ──────────────────────────────────────────────────────
// Any user can create an account with a FREE tier (5 meetings/month).
// Team-creation and team-joining require a subscription upgrade.
router.post('/register',
  authLimiter,
  validate(registerSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { email: rawEmail, name, password } = req.body as z.infer<typeof registerSchema>;
    const email = normalizeEmail(rawEmail);

    const existing = await User.findOne(emailQueryFilter(rawEmail)).lean();
    if (existing) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    const { salt, hashedPassword } = await hashPassword(password);

    const user = await User.create({ email, name, hashedPassword, passwordSalt: salt });

    // If this email was invited to team(s), join them automatically — the
    // membership starts PENDING and still needs lead approval. Non-blocking:
    // a failed link leaves the invitation PENDING for a later accept.
    try {
      const invitations = await TeamInvitation.find({
        ...emailQueryFilter(rawEmail),
        status: 'PENDING',
        expiresAt: { $gt: new Date() },
      }).lean();

      for (const invitation of invitations) {
        const existingMembership = await TeamMember.findOne({
          userId: user._id,
          teamId: invitation.teamId,
        }).lean();
        if (!existingMembership) {
          await TeamMember.create({
            userId: user._id,
            teamId: invitation.teamId,
            role: invitation.role,
            status: 'PENDING',
            invitedBy: invitation.invitedBy,
            invitedAt: invitation.createdAt,
          });
        }
        await TeamInvitation.updateOne({ _id: invitation._id }, { $set: { status: 'ACCEPTED' } });
      }
    } catch (err: any) {
      console.error('[register] Failed to link team invitation for %s: %s', email, err.message);
    }

    // Generate and send verification OTP
    // Email failure is non-blocking — user can still register and resend later.
    const otp = generateOtp();
    await setOtp(email, otp);
    await sendVerificationEmail(email, otp).catch((err) => {
      console.error('[OTP] Failed to send verification email to %s: %s', email, err.message);
    });

    await sendAuthResponse(res, user, 201);
  })
);

// ── Get subscription info ──────────────────────────────────────────────────
router.get('/subscription', apiLimiter, authenticate, asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await User.findById(req.userId!)
    .select('subscriptionTier meetingCountThisMonth meetingCountResetAt subscriptionExpiresAt')
    .lean();

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  const monthlyLimit = user.subscriptionTier === 'FREE' ? 5 : user.subscriptionTier === 'TEAM' ? 15 : 999_999;
  const meetingsRemaining = Math.max(0, monthlyLimit - user.meetingCountThisMonth);

  res.json({
    tier: user.subscriptionTier,
    meetingCountThisMonth: user.meetingCountThisMonth,
    monthlyLimit,
    meetingsRemaining,
    subscriptionExpiresAt: user.subscriptionExpiresAt?.toISOString() || null,
    isSubscribed: user.subscriptionTier !== 'FREE',
  });
}));

// ── OTP regeneration helper ────────────────────────────────────────────────
// Ensures an unverified user has a valid verification code available. Called
// on login and on session restore (refresh) so the verify-email page always
// has a working code — even when the previous one expired or was lost (e.g.
// server restart with the in-memory fallback clears all codes).
const ensureValidOtp = async (email: string): Promise<void> => {
  const otpStillValid = await hasValidOtp(email);
  if (otpStillValid) return;

  const otp = generateOtp();
  await setOtp(email, otp);
  await sendVerificationEmail(email, otp).catch((err) => {
    console.error('[OTP] Failed to send verification email to %s: %s', email, err.message);
  });
  // A fresh code resets the failed-attempt budget, matching the resend route.
  await clearOtpFailedAttempts(email);
};

// Login
router.post('/login',
  authLimiter,
  validate(loginSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { email: rawEmail, password } = req.body as z.infer<typeof loginSchema>;
    const email = normalizeEmail(rawEmail);

    const user = await User.findOne(emailQueryFilter(rawEmail)).lean() as any;
    // Accounts without a password (Google-only) can't sign in with a password —
    // keep the generic message so we don't reveal which emails exist.
    if (!user || !user.hashedPassword) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const valid = await verifyPassword(password, user.hashedPassword);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Account is inactive' });
    }

    // Unverified users must verify their email before using the app. If their
    // OTP has expired or is missing (e.g. the 5-minute TTL elapsed, Redis was
    // cleared, or the server restarted with the in-memory fallback), generate
    // and send a fresh one so the verify-email page always has a valid code.
    if (!user.isVerified) {
      await ensureValidOtp(email);
    }

    await sendAuthResponse(res, user);
  })
);

// Get current authenticated user (access token required)
router.get('/me', apiLimiter, authenticate, asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await User.findById(req.userId!)
    .select('email name isVerified hashedPassword accountType orgRole organizationId forcePasswordChange hasEnterpriseProfile activeProfile subscriptionTier createdAt updatedAt')
    .lean();

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  // Use activeProfile as the effective accountType when returning user data
  const effectiveAccountType = user.activeProfile ?? user.accountType ?? 'self';

  return res.json({
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    isVerified: user.isVerified,
    hasPassword: Boolean(user.hashedPassword),
    accountType: effectiveAccountType,
    orgRole: user.orgRole ?? null,
    organizationId: user.organizationId?.toString() ?? null,
    forcePasswordChange: user.forcePasswordChange ?? false,
    hasEnterpriseProfile: user.hasEnterpriseProfile ?? false,
    activeProfile: user.activeProfile ?? 'self',
    subscriptionTier: effectiveAccountType === 'corporate' ? 'ENTERPRISE' : (user.subscriptionTier ?? 'FREE'),
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  });
}));

// Update current authenticated user profile
router.patch(
  '/me',
  apiLimiter,
  authenticate,
  validate(updateProfileSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { name, email } = req.body as z.infer<typeof updateProfileSchema>;

    const data: Record<string, string> = {};
    if (typeof name === 'string' && name.trim()) {
      data.name = name.trim();
    }
    if (typeof email === 'string' && email.trim()) {
      data.email = normalizeEmail(email);
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({ message: 'No profile changes provided' });
    }

    const updated = await User.findByIdAndUpdate(req.userId!, data, { returnDocument: 'after' })
      .select('email name hashedPassword createdAt updatedAt')
      .lean();

    if (!updated) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Profile update returns a new access token + rotated refresh token
    await sendAuthResponse(res, updated);
  })
);

// ── Logout ────────────────────────────────────────────────────────────────
// Clears the refresh token cookie and deletes the refresh token from the DB.
router.post('/logout', apiLimiter, asyncHandler(async (req: Request, res: Response) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE] as string | undefined;
  if (rawToken) {
    const tokenHash = hashToken(rawToken);
    await RefreshToken.deleteMany({ tokenHash });
  }
  res.clearCookie(REFRESH_COOKIE, { path: '/' });
  res.clearCookie(SESSION_COOKIE, { path: '/' });
  res.json({ message: 'Logged out successfully' });
}));

// ── Refresh token ──────────────────────────────────────────────────────────
// Reads the httpOnly refresh cookie, validates the token, rotates it, and
// returns a new short-lived access token. Also returns user data so the
// frontend can restore the session in one call.
router.post('/refresh', authLimiter, asyncHandler(async (req: Request, res: Response) => {
  const userId = await validateAndRotateRefreshToken(req, res);
  if (!userId) {
    return res.status(401).json({ message: 'Session expired. Please log in again.' });
  }

  const user = await User.findById(userId)
    .select('email name isActive isVerified hashedPassword forcePasswordChange createdAt updatedAt')
    .lean();
  if (!user) {
    return res.status(401).json({ message: 'User not found' });
  }    if (!user.isActive) {
    res.clearCookie(REFRESH_COOKIE, { path: '/' });
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    return res.status(403).json({ message: 'Account is inactive' });
  }

  // Session restored for an unverified user — make sure they have a valid
  // verification code available when the frontend redirects them to
  // verify-email (the previous code may have expired while they were away).
  if (!user.isVerified) {
    await ensureValidOtp(user.email);
  }

  const accessToken = await createAccessToken(userId, user.email);

  return res.json({
    token: accessToken,
    user: {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      isVerified: user.isVerified,
      forcePasswordChange: user.forcePasswordChange ?? false,
      hasPassword: Boolean(user.hashedPassword),
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    },
  });
}));

// ── Password reset request ─────────────────────────────────────────────────
// Reset tokens are stored in Redis (with a 1-hour TTL), falling back to an
// in-memory Map when Redis is not available.

// ── SMTP email helper for password reset ────────────────────────────────────
const sendPasswordResetEmail = async (email: string, token: string): Promise<void> => {
  const smtpHost = process.env.SMTP_HOST;
  const smtpUser = process.env.SMTP_USER;
  const smtpPassword = process.env.SMTP_PASSWORD;
  const emailFrom = process.env.EMAIL_FROM || smtpUser || 'noreply@meetiva.ai';
  // Production default points to backend-served frontend (port 8000).
  // In development, set FRONTEND_APP_URL=http://localhost:5173 in backend/.env.
  const frontendUrl = process.env.FRONTEND_APP_URL || 'http://localhost:8000';
  const resetLink = `${frontendUrl}/reset-password?token=${token}`;

  if (smtpHost && smtpUser && smtpPassword) {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_PORT === '465',
      auth: {
        user: smtpUser,
        pass: smtpPassword,
      },
      family: 4, // Force IPv4 — IPv6 is unreachable in many container/cloud environments
    } as Parameters<typeof nodemailer.createTransport>[0]);

    const emailContent = passwordReset(resetLink);
    await transporter.sendMail({
      from: emailFrom,
      to: email,
      subject: emailContent.subject,
      text: emailContent.text,
      html: emailContent.html,
    });
  } else {
    // Dev fallback — log the token so developers can test the reset flow
    log.info('DEV: Password reset token', { email, token });
  }
};

const sendPasswordChangedEmail = async (userId: string): Promise<void> => {
  const user = await User.findById(userId).select('email name').lean();
  if (!user) return;

  const smtpHost = process.env.SMTP_HOST;
  const smtpUser = process.env.SMTP_USER;
  const smtpPassword = process.env.SMTP_PASSWORD;
  const emailFrom = process.env.EMAIL_FROM || smtpUser || 'noreply@meetiva.ai';

  if (smtpHost && smtpUser && smtpPassword) {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_PORT === '465',
      auth: { user: smtpUser, pass: smtpPassword },
      family: 4, // Force IPv4 — IPv6 is unreachable in many container/cloud environments
    } as Parameters<typeof nodemailer.createTransport>[0]);

    const emailContent = passwordChanged(user.name || 'there');
    await transporter.sendMail({
      from: emailFrom,
      to: user.email,
      subject: emailContent.subject,
      text: emailContent.text,
      html: emailContent.html,
    });
  }
};

router.post('/password-reset',
  authLimiter,
  validate(passwordResetSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { email: rawEmail } = req.body as z.infer<typeof passwordResetSchema>;
    const email = normalizeEmail(rawEmail);
    const user = await User.findOne(emailQueryFilter(rawEmail)).lean();

    // Always return success to avoid revealing whether the email exists
    if (!user) {
      return res.json({ message: 'If the email is registered, a reset link has been sent.' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    await setResetToken(token, user._id.toString());

    // Send the reset token via email (or log in dev if SMTP not configured)
    await sendPasswordResetEmail(email, token);

    return res.json({ message: 'If the email is registered, a reset link has been sent.' });
  })
);

// ── Password reset confirm ──────────────────────────────────────────────────
router.post('/password-reset/confirm',
  authLimiter,
  validate(passwordResetConfirmSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { token, password } = req.body as z.infer<typeof passwordResetConfirmSchema>;
    const userId = await getResetToken(token);

    if (!userId) {
      return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    const { salt, hashedPassword } = await hashPassword(password);
    await User.findByIdAndUpdate(userId, { hashedPassword, passwordSalt: salt });

    await deleteResetToken(token);

    // Invalidate all existing refresh tokens (password changed — force re-login)
    await RefreshToken.deleteMany({ userId: userId as any });
    res.clearCookie(REFRESH_COOKIE, { path: '/' });
    res.clearCookie(SESSION_COOKIE, { path: '/' });

    // Notify user that password was changed
    await sendPasswordChangedEmail(userId).catch(() => {});

    return res.json({ message: 'Password updated successfully. Please log in again.' });
  })
);

// ── Email verification OTP ──────────────────────────────────────────────────
// Stricter per-IP limit (otpLimiter) + per-email failed-attempt lockout so a
// 6-digit code can't be brute-forced by rotating IPs.
router.post('/verify-otp',
  otpLimiter,
  validate(verifyOtpSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { email: rawEmail, otp } = req.body as z.infer<typeof verifyOtpSchema>;
    const email = normalizeEmail(rawEmail);
    const user = await User.findOne(emailQueryFilter(rawEmail));

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired code' });
    }

    if (user.isVerified) {
      return res.json({ message: 'Email already verified' });
    }

    // Per-email brute-force guard: block once the attempt budget is exhausted.
    const failedAttempts = await getOtpFailedAttempts(email);
    if (failedAttempts >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({
        message: 'Too many incorrect codes. Request a new code or try again in 15 minutes.',
      });
    }

    const valid = await verifyOtp(email, otp);
    if (!valid) {
      await incrementOtpFailedAttempts(email);
      return res.status(400).json({ message: 'Invalid or expired code' });
    }

    await clearOtpFailedAttempts(email);
    await clearOtpResendCount(email);
    await User.findByIdAndUpdate(user._id, { isVerified: true });

    return res.json({ message: 'Email verified successfully' });
  })
);

// ── Resend verification OTP ────────────────────────────────────────────────
router.post('/verify-otp/resend',
  authLimiter,
  validate(resendOtpSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { email: rawEmail } = req.body as z.infer<typeof resendOtpSchema>;
    const email = normalizeEmail(rawEmail);
    const user = await User.findOne(emailQueryFilter(rawEmail)).lean();

    // Always return success to avoid revealing whether the email exists
    if (!user) {
      return res.json({ message: 'If the email is registered, a new code has been sent.' });
    }

    if (user.isVerified) {
      return res.json({ message: 'If the email is registered, a new code has been sent.' });
    }

    // Check cooldown
    const cooldownMs = await getOtpCooldown(email);
    if (cooldownMs > 0) {
      return res.status(429).json({
        message: `Please wait ${Math.ceil(cooldownMs / 1000)} seconds before requesting a new code.`,
        retryAfterMs: cooldownMs,
      });
    }

    // Cap resends per window — a fresh code resets the failed-attempt budget,
    // so without this cap an attacker could farm unlimited fresh codes by
    // rotating IPs to keep brute-forcing the 6-digit code.
    const resendCount = await getOtpResendCount(email);
    if (resendCount >= MAX_OTP_RESENDS) {
      return res.status(429).json({
        message: 'Too many verification code requests. Please try again later.',
      });
    }

    // Generate new OTP (old one is automatically discarded by setOtp)
    const otp = generateOtp();
    await setOtp(email, otp);
    await sendVerificationEmail(email, otp).catch((err) => {
      console.error('[OTP] Failed to resend verification email to %s: %s', email, err.message);
    });

    // A fresh code resets the failed-attempt budget for this email.
    await clearOtpFailedAttempts(email);
    await incrementOtpResendCount(email);

    return res.json({ message: 'If the email is registered, a new code has been sent.' });
  })
);

// ── Change password (authenticated) ─────────────────────────────────────────
router.post('/change-password',
  authenticate,
  validate(changePasswordSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { currentPassword, newPassword } = req.body as z.infer<typeof changePasswordSchema>;
    const userId = req.userId;

    const user = await User.findById(userId).select('hashedPassword');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Accounts created via Google have no password yet — let them set one
    // without a current password. Everyone else must prove the current one.
    if (user.hashedPassword) {
      if (!currentPassword) {
        return res.status(400).json({ message: 'Current password is required' });
      }
      const isMatch = await verifyPassword(currentPassword, user.hashedPassword);
      if (!isMatch) {
        return res.status(400).json({ message: 'Current password is incorrect' });
      }
    }

    const { salt, hashedPassword } = await hashPassword(newPassword);
    await User.findByIdAndUpdate(userId, { hashedPassword, passwordSalt: salt });

    // Invalidate all existing refresh tokens (password changed — force re-login)
    await RefreshToken.deleteMany({ userId: userId as any });
    res.clearCookie(REFRESH_COOKIE, { path: '/' });
    res.clearCookie(SESSION_COOKIE, { path: '/' });

    return res.json({ message: 'Password updated successfully. Please log in again.' });
  })
);

// ── Admin: upgrade user subscription tier ──────────────────────────────
// Gated by ADMIN_EMAIL env var. The authenticated user whose email matches
// ADMIN_EMAIL can upgrade themselves to PRO (enabling team features).
// Use for testing when no payment gateway is integrated.
router.post('/admin/set-tier',
  apiLimiter,
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const adminEmail = process.env.ADMIN_EMAIL;

    if (!adminEmail) {
      return res.status(501).json({ message: 'ADMIN_EMAIL not configured on server' });
    }

    // Get the authenticated user's email
    const currentUser = await User.findById(req.userId!)
      .select('email name')
      .lean();

    if (!currentUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (currentUser.email !== adminEmail) {
      return res.status(403).json({
        message: 'Your email is not authorized for admin upgrades',
      });
    }

    const { tier } = req.body as { tier?: string };

    if (!tier || !['TEAM', 'ENTERPRISE'].includes(tier)) {
      return res.status(400).json({
        message: 'Provide tier (TEAM or ENTERPRISE)',
      });
    }

    const updated = await User.findByIdAndUpdate(
      currentUser._id,
      {
        subscriptionTier: tier as 'TEAM' | 'ENTERPRISE',
        subscriptionExpiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year
      },
      { returnDocument: 'after' }
    )
      .select('email name subscriptionTier subscriptionExpiresAt')
      .lean();

    if (!updated) {
      return res.status(500).json({ message: 'Failed to update user' });
    }

    log.info('Admin upgraded user', { email: updated.email, tier });

    res.json({
      user: {
        id: updated._id.toString(),
        email: updated.email,
        name: updated.name,
        subscriptionTier: updated.subscriptionTier,
        subscriptionExpiresAt: updated.subscriptionExpiresAt?.toISOString(),
      },
    });
  })
);

// ── Google Sign-In (separate from Calendar OAuth) ─────────────────────────
// Scopes are limited to identity (openid/email/profile). No calendar access is
// requested here — a user who signs in with Google connects Google Calendar
// separately afterwards (POST /auth/google/init).
const LOGIN_SCOPES = ['openid', 'email', 'profile'];

const getGoogleLoginOAuthClient = () => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error('Google OAuth env vars are missing');
  }

  return new google.auth.OAuth2(
    clientId,
    clientSecret,
    process.env.GOOGLE_LOGIN_REDIRECT_URI || 'http://localhost:8000/auth/google/login/callback'
  );
};

/**
 * Link a Google identity (sub + verified email) to a Meetiva account and
 * return the user document to start a session for (null if no account
 * matched).
 *
 * Matching order: googleId first, then email — so an email/password account
 * can sign in with Google and keep the same Meetiva account. Every write that
 * touches the unique googleId index is guarded against duplicate-key errors:
 * the index allows ONE Meetiva account per Google identity, and when a
 * concurrent sign-in (or a pre-existing duplicate record) already claimed it,
 * we sign into THAT account instead of failing. An account that is already
 * linked to a different Google identity keeps its original link — it is never
 * overwritten, so two Google accounts sharing one inbox can't ping-pong the
 * link on every sign-in.
 */
const linkGoogleIdentity = async (
  googleId: string,
  email: string, // canonical email — used when creating a new account
  rawEmail: string, // original Google email — used for legacy-dotted lookups
  name: string
): Promise<any | null> => {
  let user = await User.findOne({ googleId }).lean() as any;
  if (!user) {
    user = await User.findOne(emailQueryFilter(rawEmail)).lean() as any;
  }

  if (user) {
    // Existing account — mark the email verified (Google has already verified
    // it). Only LINK the Google identity when the account has no link yet: if
    // it is linked to a DIFFERENT Google account (two Google identities
    // sharing one inbox), keep the original link instead of overwriting it —
    // overwriting would ping-pong the link between the two identities on
    // every sign-in.
    const updates: Record<string, unknown> = {};
    if (!user.googleId) {
      updates.googleId = googleId;
    }
    if (!user.isVerified) {
      updates.isVerified = true;
    }

    if (Object.keys(updates).length > 0) {
      try {
        await User.updateOne({ _id: user._id }, { $set: updates });
        if (updates.googleId) user.googleId = googleId;
        if (updates.isVerified) user.isVerified = true;
      } catch (error: any) {
        // The Google identity was claimed by another account between our
        // lookup and this write. Never steal it — sign into the owner.
        if (error?.code === 11000) {
          user = await User.findOne({ googleId }).lean() as any;
          if (user && !user.isVerified) {
            await User.updateOne({ _id: user._id }, { $set: { isVerified: true } });
          }
        } else {
          throw error;
        }
      }
    }
    return user;
  }

  // New account via Google — no password yet (hashedPassword: null). The user
  // can set one later in Settings to also log in with email/password.
  try {
    const created = await User.create({
      email,
      name,
      hashedPassword: null,
      isVerified: true,
      googleId,
    });
    return created.toObject() as any;
  } catch (error: any) {
    if (error?.code !== 11000) throw error;
    // Concurrent sign-in (or a registration that landed between our lookup and
    // create): the sparse unique index on googleId — or the unique email index
    // — rejected the create. Re-resolve and link instead of failing.
    let winner = await User.findOne({ googleId }).lean() as any;
    if (!winner) {
      winner = await User.findOne(emailQueryFilter(rawEmail)).lean() as any;
    }
    if (winner) {
      // Same rule as above: never overwrite an existing Google link.
      const winnerUpdates: Record<string, unknown> = {};
      if (!winner.googleId) {
        winnerUpdates.googleId = googleId;
      }
      if (!winner.isVerified) {
        winnerUpdates.isVerified = true;
      }
      if (Object.keys(winnerUpdates).length > 0) {
        try {
          await User.updateOne({ _id: winner._id }, { $set: winnerUpdates });
          if (winnerUpdates.googleId) winner.googleId = googleId;
          if (winnerUpdates.isVerified) winner.isVerified = true;
        } catch (linkError: any) {
          if (linkError?.code === 11000) {
            winner = await User.findOne({ googleId }).lean() as any;
          } else {
            throw linkError;
          }
        }
      }
    }
    return winner;
  }
};

/**
 * GET /auth/google/login — start Google Sign-In.
 * Bounces the browser to Google's consent screen with identity-only scopes.
 */
router.get('/google/login', authLimiter, asyncHandler(async (req: Request, res: Response) => {
  const loginOAuthClient = getGoogleLoginOAuthClient();
  const state = crypto.randomBytes(24).toString('hex');

  res.cookie(LOGIN_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 10 * 60 * 1000,
  });

  const authUrl = loginOAuthClient.generateAuthUrl({
    access_type: 'online',
    scope: LOGIN_SCOPES,
    state,
    prompt: 'select_account',
  });

  return res.redirect(authUrl);
}));

/**
 * GET /auth/google/login/callback — Google redirects here after consent.
 *
 * Verifies the Google identity, then links the account:
 *  - existing user (matched by googleId, then by email) → reuse that Meetiva
 *    account, never create a duplicate User document
 *  - new user → create the Meetiva account (email already verified by Google,
 *    no password since login happens through Google)
 *
 * Starts a Meetiva session via the same httpOnly refresh-cookie mechanism and
 * redirects to the frontend, which restores the session through /auth/refresh.
 */
router.get('/google/login/callback', authLimiter, asyncHandler(async (req: Request, res: Response) => {
  const frontendUrl = process.env.FRONTEND_APP_URL || 'http://localhost:8000';

  const fail = (reason: string) => {
    res.clearCookie(LOGIN_STATE_COOKIE);
    return res.redirect(`${frontendUrl}/login?googleLogin=error&reason=${encodeURIComponent(reason)}`);
  };

  const returnedState = typeof req.query.state === 'string' ? req.query.state : '';
  const stateFromCookie = req.cookies?.[LOGIN_STATE_COOKIE] as string | undefined;

  if (!returnedState || !stateFromCookie || returnedState !== stateFromCookie) {
    return fail('invalid_state');
  }

  // User denied consent on Google's screen — return them to the login page
  // with a friendly message instead of a generic failure.
  if (typeof req.query.error === 'string') {
    return fail('denied');
  }

  const code = typeof req.query.code === 'string' ? req.query.code : '';
  if (!code) {
    return fail('missing_code');
  }

  let payload;
  try {
    const loginOAuthClient = getGoogleLoginOAuthClient();
    const { tokens } = await loginOAuthClient.getToken(code);

    if (!tokens.id_token) {
      return fail('verification_failed');
    }

    // Verify the ID token signature + audience — this is the proof that the
    // identity came from Google for OUR client, not a forged token.
    const ticket = await loginOAuthClient.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch (error) {
    log.error('Google login token verification failed', {
      error: error instanceof Error ? error.message : String(error),
    });
    return fail('verification_failed');
  }

  const emailVerified = payload?.email_verified === true;
  const googleEmail = payload?.email;
  const googleId = payload?.sub;
  // sub is always present on valid Google ID tokens, but guard it anyway:
  // querying with an undefined googleId would match users that have no Google
  // link yet (googleId: null), which could link the wrong account.
  if (!payload || !googleId || !emailVerified || !googleEmail) {
    return fail('unverified_email');
  }

  const email = normalizeEmail(googleEmail);
  const name = (payload.name || email.split('@')[0] || 'Google User').trim();

  res.clearCookie(LOGIN_STATE_COOKIE);

  try {
    // ── Account linking ──────────────────────────────────────────────────
    // Match by Google ID first, then by email, so someone who registered with
    // email/password can sign in with Google and keep the same Meetiva
    // account. Conflicts on the unique googleId index resolve to the account
    // that already owns the identity instead of surfacing a duplicate-key
    // error ("A record with this googleId already exists.").
    const user = await linkGoogleIdentity(googleId, email, googleEmail, name);

    if (!user || !user.isActive) {
      return fail('inactive');
    }

    // Start a Meetiva session — same httpOnly refresh cookie as email login.
    // The frontend restores the access token via POST /auth/refresh on mount.
    await createAndSetRefreshToken(res, user._id.toString());

    // New Google-created accounts have no password (hashedPassword: null).
    // Redirect them to Profile so they can set one before using the app.
    const hasPassword = !!user.hashedPassword;
    return res.redirect(`${frontendUrl}/dashboard${hasPassword ? '' : '/profile'}`);
  } catch (error) {
    log.error('Google login session setup failed', {
      error: error instanceof Error ? error.message : String(error),
    });
    return fail('server_error');
  }
}));

/**
 * POST /auth/google/init — Secure OAuth initialization.
 */
router.post('/google/init', apiLimiter, authenticate, asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.userId!;
  const oauthClient = getGoogleOAuthClient();
  const forceConsent = req.query.force === '1';
  const existingGoogleAuth = await GoogleCalendarAuth.findOne({ userId: userId as any })
    .select('_id')
    .lean();

  const state = crypto.randomBytes(24).toString('hex');

  res.cookie(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 10 * 60 * 1000,
  });

  res.cookie(OAUTH_UID_COOKIE, userId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 10 * 60 * 1000,
  });

  const authUrl = oauthClient.generateAuthUrl({
    access_type: 'offline',
    scope: googleCalendarScopes,
    state,
    include_granted_scopes: true,
    ...(forceConsent || !existingGoogleAuth ? { prompt: 'consent' } : {}),
  });

  return res.json({ authUrl });
}));

router.get('/google/callback', authLimiter, asyncHandler(async (req: Request, res: Response) => {
  const returnedState = typeof req.query.state === 'string' ? req.query.state : '';
  const stateFromCookie = req.cookies?.[OAUTH_STATE_COOKIE] as string | undefined;
  const userId = req.cookies?.[OAUTH_UID_COOKIE] as string | undefined;

  if (!returnedState || !stateFromCookie || returnedState !== stateFromCookie) {
    return res.status(400).json({ message: 'Invalid OAuth state.' });
  }

  if (!userId) {
    return res.status(400).json({ message: 'Missing OAuth user context.' });
  }

  const code = typeof req.query.code === 'string' ? req.query.code : '';
  if (!code) {
    return res.status(400).json({ message: 'Missing OAuth code.' });
  }

  const oauthClient = getGoogleOAuthClient();
  const { tokens } = await oauthClient.getToken(code);

  await upsertGoogleTokens(userId, {
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
    expiry_date: tokens.expiry_date,
    token_type: tokens.token_type,
    scope: tokens.scope,
  });

  res.clearCookie(OAUTH_STATE_COOKIE);
  res.clearCookie(OAUTH_UID_COOKIE);

  const frontendRedirect = process.env.FRONTEND_APP_URL || 'http://localhost:8000';
  return res.redirect(`${frontendRedirect}/dashboard/workspace?googleConnected=1`);
}));

// ── Self-service account deletion ──────────────────────────────────────────
// Regular ('self') accounts are permanently deleted together with ALL of
// their data (meetings, summaries, transcripts, tasks, notifications, team
// memberships, chat messages, OAuth + refresh tokens) via the User model's
// cascade hooks. Corporate/enterprise users cannot self-delete — their org
// admin must remove them through the soft-delete flow (removeUser) so
// organization data and seats stay intact.
router.delete('/me',
  apiLimiter,
  authenticate,
  validate(deleteAccountSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { password } = req.body as z.infer<typeof deleteAccountSchema>;
    const userId = req.userId!;

    const user = await User.findById(userId)
      .select('hashedPassword accountType orgRole organizationId isRemoved');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.isRemoved) {
      return res.status(400).json({ message: 'Account is already removed' });
    }

    if (user.accountType === 'corporate') {
      return res.status(403).json({
        message:
          'Your account is managed by your organization. Please contact your organization admin to have your account removed.',
      });
    }

    // Google-only accounts have no password — the authenticated session is the
    // proof of identity, so skip re-verification for them.
    if (user.hashedPassword) {
      const valid = await verifyPassword(password, user.hashedPassword);
      if (!valid) {
        return res.status(400).json({ message: 'Incorrect password' });
      }
    }

    // Document deleteOne() triggers the User schema cascade hook, permanently
    // removing the user record and all of their data.
    await user.deleteOne();

    res.clearCookie(REFRESH_COOKIE, { path: '/' });
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    log.info('User permanently deleted their account', { userId });

    return res.json({ message: 'Account deleted successfully' });
  })
);

// ── Profile switching ──────────────────────────────────────────────────────
// Toggle between Individual (self) and Enterprise (corporate) profiles.
// Only available to users who have both profiles (hasEnterpriseProfile === true).
router.post(
  '/profile/switch',
  apiLimiter,
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.userId!;
    const parsed = z.object({ profile: z.enum(['self', 'corporate']) }).safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({ message: 'Profile must be "self" or "corporate"' });
    }

    const profile = parsed.data.profile;

    const user = await User.findById(userId)
      .select('hasEnterpriseProfile accountType organizationId orgRole')
      .lean();

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!user.hasEnterpriseProfile) {
      return res.status(403).json({ message: 'No enterprise profile. Join an organization to enable profile switching.' });
    }

    if (profile === 'corporate' && !user.organizationId) {
      return res.status(400).json({ message: 'Not linked to any organization' });
    }

    // If switching to corporate, verify org is active
    if (profile === 'corporate') {
      const org = await Organization.findById(user.organizationId).select('status').lean();
      if (!org || org.status !== 'active') {
        return res.status(403).json({ message: 'Organization is not active' });
      }
    }

    const updated = await User.findByIdAndUpdate(
      userId,
      { activeProfile: profile },
      { returnDocument: 'after' }
    )
      .select('email name activeProfile subscriptionTier orgRole organizationId hasEnterpriseProfile')
      .lean();

    if (!updated) {
      return res.status(500).json({ message: 'Failed to switch profile' });
    }

    log.info('Profile switched', { userId, profile });

    return res.json({
      activeProfile: updated.activeProfile,
      accountType: profile,
      subscriptionTier: profile === 'corporate' ? 'ENTERPRISE' : updated.subscriptionTier,
    });
  })
);

// ── Get user's enterprise profile info ──────────────────────────────────────
router.get(
  '/enterprise-info',
  apiLimiter,
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.userId!;

    const user = await User.findById(userId)
      .select('hasEnterpriseProfile organizationId orgRole activeProfile')
      .lean();

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    let orgInfo = null;
    if (user.organizationId) {
      orgInfo = await Organization.findById(user.organizationId)
        .select('name slug status')
        .lean();
    }

    return res.json({
      hasEnterpriseProfile: user.hasEnterpriseProfile ?? false,
      organizationId: user.organizationId?.toString() ?? null,
      orgRole: user.orgRole ?? null,
      activeProfile: user.activeProfile ?? 'self',
      organization: orgInfo
        ? { id: orgInfo._id.toString(), name: orgInfo.name, slug: orgInfo.slug, status: orgInfo.status }
        : null,
    });
  })
);

export default router;
