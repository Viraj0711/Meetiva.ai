import { Router, Response } from 'express';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { hashPassword } from '../lib/password';
import z from 'zod';
import { authenticate, AuthRequest } from '../middleware/auth';
import { authorize } from '../middleware/authorize';
import { apiLimiter } from '../lib/rateLimiters';
import { createLogger } from '../lib/logger';
import {
  validate,
  validateObjectIdParam,
  createTeamSchema,
  inviteMemberSchema,
  updateMemberRoleSchema,
  updateMemberProfileSchema,
  chatMessageSchema,
} from '../lib/validation';
import type { NotificationType } from '../lib/shared';
import { asyncHandler } from '../lib/errors';
import { normalizeEmail, emailQueryFilter } from '../lib/email';
import { teamInvitation } from '../lib/emailTemplates';
import { requireSubscription } from '../lib/subscription';
import User from '../models/User';
import Team from '../models/Team';
import TeamMember from '../models/TeamMember';
import TeamInvitation from '../models/TeamInvitation';
import TeamChatMessage from '../models/TeamChatMessage';
import Notification from '../models/Notification';
import RefreshToken from '../models/RefreshToken';
import Organization from '../models/Organization';
import Project from '../models/Project';
import { Types } from 'mongoose';

const log = createLogger('meetiva:teams');

const router = Router();

// Validate all route params as MongoDB ObjectId
router.param('teamId', validateObjectIdParam('teamId'));
router.param('userId', validateObjectIdParam('userId'));
router.param('invitationId', validateObjectIdParam('invitationId'));

const generateTemporaryPassword = (): string => {
  return `Tm!${crypto.randomBytes(4).toString('hex')}A9`;
};

const generateInviteCode = (): string => {
  return crypto.randomBytes(16).toString('hex');
};

const getAcceptedMembership = async (teamId: string, userId: string) => {
  return TeamMember.findOne({
    userId: new Types.ObjectId(userId),
    teamId: new Types.ObjectId(teamId),
    status: 'ACCEPTED',
  }).lean();
};

// Transport follows the same inline pattern as auth.ts / deadlineNotifier.ts
const sendTeamInvitationEmail = async (
  to: string,
  mail: { subject: string; text: string; html: string }
): Promise<void> => {
  const smtpHost = process.env.SMTP_HOST;
  const smtpUser = process.env.SMTP_USER;
  const smtpPassword = process.env.SMTP_PASSWORD;
  if (!smtpHost || !smtpUser || !smtpPassword) {
    log.warn('SMTP not configured — team invitation email not sent', { email: to });
    return;
  }
  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_PORT === '465',
    auth: { user: smtpUser, pass: smtpPassword },
  } as Parameters<typeof nodemailer.createTransport>[0]);
  await transporter.sendMail({
    from: process.env.EMAIL_FROM || smtpUser || 'noreply@meetiva.ai',
    to,
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
  });
};

// Create a new team — requires an active subscription
router.post(
  '/',
  apiLimiter,
  authenticate,
  validate(createTeamSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    // Only subscribed users can create teams
    await requireSubscription(req.userId!);

    const existingMemberships = await TeamMember.find({
      userId: new Types.ObjectId(req.userId!),
      status: 'ACCEPTED',
    })
      .select('role')
      .lean();

    const canCreateTeam =
      existingMemberships.length === 0 ||
      existingMemberships.some((membership) => membership.role === 'LEAD' || membership.role === 'MANAGER');

    if (!canCreateTeam) {
      return res.status(403).json({
        message: 'Only team leaders can create teams',
      });
    }

    const { name, description } = req.body as z.infer<typeof createTeamSchema>;

    // Generate a unique 128-bit cryptographically random invite code
    let inviteCode: string;
    let codeExists = true;
    do {
      inviteCode = generateInviteCode();
      codeExists = !!(await Team.findOne({ inviteCode }).lean());
    } while (codeExists);

    // Create the team
    const team = await Team.create({
      name,
      description: description || null,
      inviteCode,
    });

    // Add the creator as LEAD with ACCEPTED status
    const teamMember = await TeamMember.create({
      userId: new Types.ObjectId(req.userId!),
      teamId: team._id,
      role: 'LEAD',
      status: 'ACCEPTED',
      acceptedAt: new Date(),
    });

    log.info('Team created', { teamId: String(team._id), userId: req.userId });

    res.status(201).json({
      team: {
        id: team._id.toString(),
        name: team.name,
        description: team.description,
        inviteCode: team.inviteCode,
        createdAt: team.createdAt.toISOString(),
        updatedAt: team.updatedAt.toISOString(),
      },
      membership: {
        role: teamMember.role,
        status: teamMember.status,
        acceptedAt: teamMember.acceptedAt?.toISOString(),
      },
    });
  })
);

// Get all teams for current user
router.get('/', apiLimiter, authenticate, asyncHandler(async (req: AuthRequest, res: Response) => {
  const teamMembers = await TeamMember.find({ userId: new Types.ObjectId(req.userId!), status: 'ACCEPTED' })
    .populate('teamId')
    .lean() as any[];

  const teams = teamMembers
    .map(tm => {
      const teamDoc = tm.teamId as any;
      if (!teamDoc) return null; // team was deleted — skip it
      return {
        id: teamDoc._id?.toString() || teamDoc.toString(),
        name: teamDoc.name || '',
        description: teamDoc.description || null,
        inviteCode: teamDoc.inviteCode || '',
        role: tm.role,
        status: tm.status,
        joinedAt: tm.acceptedAt?.toISOString() || tm.createdAt.toISOString(),
        createdAt: teamDoc.createdAt?.toISOString?.(),
        updatedAt: teamDoc.updatedAt?.toISOString?.(),
      };
    })
    .filter((t): t is any => t !== null);

  res.json({ teams });
}));

// Get team follow-up chat statistics for analytics dashboards
router.get('/chat/stats', apiLimiter, authenticate, asyncHandler(async (req: AuthRequest, res: Response) => {
  const range = (req.query.range as string) || 'month';
  const daysByRange: Record<string, number> = {
    week: 7,
    month: 30,
    quarter: 90,
    year: 365,
  };
  const days = daysByRange[range] || 30;

  const memberships = await TeamMember.find({
    userId: new Types.ObjectId(req.userId!),
    status: 'ACCEPTED',
  })
    .populate('teamId', 'name')
    .lean() as any[];

  const teamIds = memberships
    .map((membership) => {
      const teamDoc = membership.teamId as any;
      if (!teamDoc) return null; // team was deleted — skip it
      return teamDoc._id || teamDoc;
    })
    .filter((id): id is any => id !== null);
  if (teamIds.length === 0) {
    return res.json({
      totalMessages: 0,
      followUpsLast7Days: 0,
      dailyTrend: [],
      teamStats: [],
    });
  }

  const sinceDate = new Date();
  sinceDate.setDate(sinceDate.getDate() - days);

  const lastWeekDate = new Date();
  lastWeekDate.setDate(lastWeekDate.getDate() - 7);

  const [rangeMessages, lastWeekCount, totalMessagesCount] = await Promise.all([
    TeamChatMessage.find({
      teamId: { $in: teamIds },
      createdAt: { $gte: sinceDate },
    })
      .select('teamId userId createdAt')
      .sort({ createdAt: 1 })
      .limit(10000)
      .lean(),
    TeamChatMessage.countDocuments({
      teamId: { $in: teamIds },
      createdAt: { $gte: lastWeekDate },
    }),
    TeamChatMessage.countDocuments({
      teamId: { $in: teamIds },
    }),
  ]);

  const dailyMap = new Map<string, number>();
  const teamMap = new Map<string, { messageCount: number; lastMessageAt: Date | null; participants: Set<string> }>();

  for (const membership of memberships) {
    const teamDoc = membership.teamId as any;
    if (!teamDoc) continue; // team was deleted — skip it
    const teamIdStr = teamDoc._id?.toString() || teamDoc.toString();
    teamMap.set(teamIdStr, {
      messageCount: 0,
      lastMessageAt: null,
      participants: new Set<string>(),
    });
  }

  rangeMessages.forEach((message) => {
    const day = message.createdAt.toISOString().slice(0, 10);
    dailyMap.set(day, (dailyMap.get(day) || 0) + 1);

    const teamIdStr = message.teamId.toString();
    const teamStats = teamMap.get(teamIdStr);
    if (teamStats) {
      teamStats.messageCount += 1;
      teamStats.participants.add(message.userId.toString());
      if (!teamStats.lastMessageAt || message.createdAt > teamStats.lastMessageAt) {
        teamStats.lastMessageAt = message.createdAt;
      }
    }
  });

  const dailyTrend = Array.from(dailyMap.entries())
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const teamStats = memberships
    .map((membership) => {
      const teamDoc = membership.teamId as any;
      if (!teamDoc) return null; // team was deleted — skip it
      const teamIdStr = teamDoc._id?.toString() || teamDoc.toString();
      const stats = teamMap.get(teamIdStr);
      return {
        teamId: teamIdStr,
        teamName: teamDoc.name || 'Unknown',
        messageCount: stats?.messageCount || 0,
        activeParticipants: stats?.participants.size || 0,
        lastMessageAt: stats?.lastMessageAt?.toISOString() || null,
      };
    })
    .filter((s): s is any => s !== null);

  res.json({
    totalMessages: totalMessagesCount,
    followUpsLast7Days: lastWeekCount,
    dailyTrend,
    teamStats,
  });
}));

// Get a specific team for current user
router.get('/:teamId', apiLimiter, authenticate, asyncHandler(async (req: AuthRequest, res: Response) => {
  const { teamId } = req.params as { teamId: string };

  const membership = await getAcceptedMembership(teamId, req.userId!);
  if (!membership || membership.status !== 'ACCEPTED') {
    return res.status(403).json({ message: 'Not a member of this team' });
  }

  const team = await Team.findById(teamId).lean();

  if (!team) {
    return res.status(404).json({ message: 'Team not found' });
  }

  res.json({
    id: team._id.toString(),
    name: team.name,
    description: team.description,
    role: membership.role,
    createdAt: team.createdAt.toISOString(),
    updatedAt: team.updatedAt.toISOString(),
    joinedAt: membership.acceptedAt?.toISOString() || membership.createdAt.toISOString(),
  });
}));

// Get team chat messages for follow-up discussion
router.get('/:teamId/chat/messages', apiLimiter, authenticate, asyncHandler(async (req: AuthRequest, res: Response) => {
  const { teamId } = req.params as { teamId: string };
  const limitInput = parseInt((req.query.limit as string) || '50', 10);
  const limit = Number.isNaN(limitInput) ? 50 : Math.min(Math.max(limitInput, 1), 200);
  const before = req.query.before as string | undefined;

  const membership = await getAcceptedMembership(teamId, req.userId!);
  if (!membership || membership.status !== 'ACCEPTED') {
    return res.status(403).json({ message: 'Not a member of this team' });
  }

  let beforeDate: Date | undefined;
  if (before) {
    beforeDate = new Date(before);
    if (Number.isNaN(beforeDate.getTime())) {
      return res.status(400).json({ message: 'Invalid before timestamp' });
    }
  }

  const messages = await TeamChatMessage.find({
    teamId: new Types.ObjectId(teamId),
    ...(beforeDate ? { createdAt: { $lt: beforeDate } } : {}),
  })
    .select('teamId userId message createdAt updatedAt')
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  if (messages.length === 0) {
    return res.json({ messages: [] });
  }

  const userIds = Array.from(new Set(messages.map((message) => message.userId.toString())));
  const users = await User.find({ _id: { $in: userIds.map((id) => new Types.ObjectId(id)) } })
    .select('name email')
    .lean();

  const userMap = new Map(users.map((user) => [user._id.toString(), user]));

  const orderedMessages = messages
    .reverse()
    .map((message) => ({
      id: message._id.toString(),
      teamId: message.teamId.toString(),
      userId: message.userId.toString(),
      userName: userMap.get(message.userId.toString())?.name || 'Unknown member',
      userEmail: userMap.get(message.userId.toString())?.email || '',
      message: message.message,
      createdAt: message.createdAt.toISOString(),
      updatedAt: message.updatedAt.toISOString(),
    }));

  res.json({ messages: orderedMessages });
}));

// Post a follow-up message to team chat
router.post(
  '/:teamId/chat/messages',
  apiLimiter,
  authenticate,
  validate(chatMessageSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { teamId } = req.params as { teamId: string };
    const membership = await getAcceptedMembership(teamId, req.userId!);
    if (!membership || membership.status !== 'ACCEPTED') {
      return res.status(403).json({ message: 'Not a member of this team' });
    }

    const created = await TeamChatMessage.create({
      teamId: new Types.ObjectId(teamId),
      userId: new Types.ObjectId(req.userId!),
      message: req.body.message,
    });

    const user = await User.findById(req.userId!)
      .select('name email')
      .lean();

    res.status(201).json({
      message: {
        id: created._id.toString(),
        teamId: created.teamId.toString(),
        userId: created.userId.toString(),
        userName: user?.name || 'Unknown',
        userEmail: user?.email || '',
        message: created.message,
        createdAt: created.createdAt.toISOString(),
        updatedAt: created.updatedAt.toISOString(),
      },
    });
  })
);

// Get team members with hierarchy-aware visibility
router.get(
  '/:teamId/members',
  apiLimiter,
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { teamId } = req.params as { teamId: string };

    // Check if user is an approved member of this team (PENDING members
    // awaiting lead approval can't view the roster yet)
    const userMembership = await TeamMember.findOne({
      userId: new Types.ObjectId(req.userId!),
      teamId: new Types.ObjectId(teamId),
      status: 'ACCEPTED',
    }).lean();

    if (!userMembership || userMembership.status !== 'ACCEPTED') {
      return res.status(403).json({ message: 'Not a member of this team' });
    }

    // Get all members
    const allMembers = await TeamMember.find({ teamId: new Types.ObjectId(teamId) })
      .populate('userId', 'name email')
      .lean() as any[];

    const members = allMembers.map(tm => ({
      userId: tm.userId._id?.toString() || tm.userId.toString(),
      name: tm.userId.name || '',
      email: tm.userId.email || '',
      role: tm.role,
      status: tm.status,
      joinedAt: tm.acceptedAt?.toISOString() || tm.createdAt.toISOString(),
    }));

    res.json({ members });
  })
);

// Leader-only invite: creates MEMBER credentials and membership in one step.
router.post(
  '/:teamId/invite',
  apiLimiter,
  authenticate,
  validate(inviteMemberSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { teamId } = req.params as { teamId: string };
    const rawInviteEmail = String(req.body.email);
    const normalizedEmail = normalizeEmail(rawInviteEmail);

    // Check if requester is member of this team
    const requesterMembership = await TeamMember.findOne({
      userId: new Types.ObjectId(req.userId!),
      teamId: new Types.ObjectId(teamId),
      status: 'ACCEPTED',
    }).lean();

    if (!requesterMembership) {
      return res.status(403).json({ message: 'Not a member of this team' });
    }

    // Tiered invite permission: a requester may only invite roles at or below
    // their own level (LEAD invites MEMBER; MANAGER invites MEMBER/LEAD).
    const inviteRole = (req.body as { role?: string }).role ?? 'MEMBER';
    if (!['MEMBER', 'MANAGER', 'LEAD'].includes(inviteRole)) {
      return res.status(400).json({ message: 'Invalid role' });
    }
    const canInvite: Record<string, string[]> = {
      LEAD: ['MEMBER'],
      MANAGER: ['MEMBER', 'LEAD'],
    };
    if (!canInvite[requesterMembership.role]?.includes(inviteRole)) {
      return res.status(403).json({
        message: `A ${requesterMembership.role} cannot invite a ${inviteRole}`,
      });
    }

    // Only link the invitation to an existing account — never pre-create an
    // account for an arbitrary email (that let an inviter claim any identity
    // and receive its password). Invitees register themselves, then accept
    // the pending invitation (see /invitations/:invitationId/accept).
    const user = await User.findOne(emailQueryFilter(rawInviteEmail)).lean();

    // If user exists and is already a member, error
    if (user) {
      const existingMembership = await TeamMember.findOne({
        userId: user._id,
        teamId: new Types.ObjectId(teamId),
      }).lean();

      if (existingMembership) {
        return res.status(400).json({ message: 'User is already a member of this team' });
      }
    }

    // Create a PENDING team invitation instead of auto-adding
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    // Remove any existing invitation for this email + team (PENDING, ACCEPTED
    // or DECLINED) so re-inviting never crashes on the unique index.
    await TeamInvitation.deleteMany({
      teamId: new Types.ObjectId(teamId),
      email: normalizedEmail,
    });

    const invitation = await TeamInvitation.create({
      email: normalizedEmail,
      teamId: new Types.ObjectId(teamId),
      role: inviteRole as 'MANAGER' | 'LEAD' | 'MEMBER',
      invitedBy: new Types.ObjectId(req.userId!),
      status: 'PENDING',
      expiresAt,
    });

    log.info('Team invitation created', { userId: req.userId, email: normalizedEmail, teamId, role: inviteRole });

    // Branch the invite email on whether the email already has an account.
    // Registered users get a login link + an in-app notification they can
    // accept/decline; unregistered users get the registration link.
    const team = await Team.findById(teamId).select('name').lean();
    const baseUrl = process.env.FRONTEND_APP_URL || 'http://localhost:5173';
    const invitationId = invitation._id.toString();
    let acceptUrl: string;
    let notificationCreated = false;

    if (user) {
      // Registered — send to login; after login the invite is auto-accepted.
      acceptUrl = `${baseUrl}/login?invitation=${invitationId}`;
      // In-app notification with Accept/Decline for the registered user.
      const inviter = await User.findById(req.userId!).select('name email').lean();
      try {
        await Notification.create({
          userId: user._id,
          type: 'SYSTEM' as const,
          teamInvitationId: invitation._id,
          title: 'New team invitation',
          message: `${inviter?.name || inviter?.email} invited you to join ${team?.name || 'a team'} as a ${inviteRole}.`,
          channel: 'in_app',
        });
        notificationCreated = true;
      } catch (err) {
        log.warn('Invitation notification failed', { email: normalizedEmail, error: (err as Error).message });
      }
    } else {
      // Not registered — registration link, prefilled email.
      acceptUrl = `${baseUrl}/register?invitation=${invitationId}&email=${encodeURIComponent(normalizedEmail)}`;
    }

    // Email failure is non-blocking (lead can re-invite).
    await sendTeamInvitationEmail(normalizedEmail, teamInvitation(team?.name || 'a team', acceptUrl)).catch((err) => {
      log.warn('Team invitation email failed', { email: normalizedEmail, error: (err as Error).message });
    });

    res.status(201).json({
      invitation: {
        id: invitationId,
        email: normalizedEmail,
        role: invitation.role,
        status: invitation.status,
        expiresAt: invitation.expiresAt.toISOString(),
      },
      message: user
        ? `Invitation sent to ${normalizedEmail}. They can accept it from their notifications or at their next login.`
        : `Invitation sent to ${normalizedEmail}. They must register and be approved by a team lead.`,
      notificationCreated,
    });
  })
);

// Get pending invitations for current user
router.get('/pending/invitations', apiLimiter, authenticate, asyncHandler(async (req: AuthRequest, res: Response) => {
  const currentUser = await User.findById(req.userId!).lean();

  if (!currentUser) {
    return res.status(404).json({ message: 'User not found' });
  }

  const invitations = await TeamInvitation.find({
    ...emailQueryFilter(currentUser.email),
    status: 'PENDING',
    expiresAt: { $gt: new Date() },
  })
    .populate('teamId', 'name')
    .populate('invitedBy', 'name email')
    .lean() as any[];

  const formattedInvitations = invitations.map(inv => ({
    id: inv._id.toString(),
    teamId: (inv.teamId as any)._id?.toString() || inv.teamId.toString(),
    teamName: (inv.teamId as any).name || '',
    role: inv.role,
    invitedBy: (inv.invitedBy as any).name || '',
    createdAt: inv.createdAt.toISOString(),
    expiresAt: inv.expiresAt.toISOString(),
  }));

  res.json({ invitations: formattedInvitations });
}));

// Accept an invitation — requires an active subscription
// After user accepts, membership is created in PENDING status awaiting LEAD approval.
router.post(
  '/invitations/:invitationId/accept',
  apiLimiter,
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { invitationId } = req.params;

    const invitation = await TeamInvitation.findById(invitationId).lean();

    if (!invitation) {
      return res.status(404).json({ message: 'Invitation not found' });
    }

    if (invitation.status !== 'PENDING') {
      return res.status(400).json({ message: 'Invitation is no longer valid' });
    }

    if (invitation.expiresAt < new Date()) {
      return res.status(400).json({ message: 'Invitation has expired' });
    }

    // Get current user's email
    const currentUser = await User.findById(req.userId!).lean();

    if (!currentUser || normalizeEmail(currentUser.email) !== normalizeEmail(invitation.email)) {
      return res.status(403).json({ message: 'This invitation is not for you' });
    }

    // New accounts are FREE by default — the old accept-time subscription gate
    // would block the very users this flow is for, so it is intentionally not
    // enforced here (the register auto-join path also skips it).

    // Create team membership in PENDING status (awaiting LEAD approval)
    const teamMember = await TeamMember.create({
      userId: new Types.ObjectId(req.userId!),
      teamId: invitation.teamId,
      role: invitation.role,
      status: 'PENDING',
      invitedBy: invitation.invitedBy,
      invitedAt: invitation.createdAt,
    });

    // Claim the invitation atomically (only if still PENDING) so concurrent
    // accepts can't both succeed and race on the unique membership index.
    const claimed = await TeamInvitation.findOneAndUpdate(
      { _id: invitationId, status: 'PENDING' },
      { $set: { status: 'ACCEPTED' } },
      { returnDocument: 'after' }
    ).lean();
    if (!claimed) {
      return res.status(400).json({ message: 'Invitation is no longer valid' });
    }

    // Mark the invitation notification as read so it stops being actionable.
    await Notification.updateMany(
      { teamInvitationId: invitationId },
      { $set: { isRead: true, readAt: new Date() } }
    );

    log.info('User accepted invitation', { userId: req.userId, teamId: String(invitation.teamId) });

    // Notify the LEAD about the pending approval
    const leadMembers = await TeamMember.find({
      teamId: invitation.teamId,
      role: 'LEAD',
      status: 'ACCEPTED',
    })
      .select('userId')
      .lean();

    if (leadMembers.length > 0) {
      await Notification.insertMany(
        leadMembers.map((lead) => ({
          userId: lead.userId,
          type: 'SYSTEM' as const satisfies NotificationType,
          title: 'Pending member approval',
          message: `${currentUser.name} (${currentUser.email}) accepted their invitation to join your team and is awaiting your approval.`,
        }))
      );
    }

    res.json({
      teamMember: {
        teamId: teamMember.teamId.toString(),
        role: teamMember.role,
        status: 'PENDING',
        message: 'Your request has been sent to the team lead for approval.',
      },
    });
  })
);

// Decline an invitation — marks the invitation DECLINED and notifies the inviter.
router.post(
  '/invitations/:invitationId/decline',
  apiLimiter,
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { invitationId } = req.params;

    const invitation = await TeamInvitation.findById(invitationId).lean();

    if (!invitation) {
      return res.status(404).json({ message: 'Invitation not found' });
    }

    if (invitation.status !== 'PENDING') {
      return res.status(400).json({ message: 'Invitation is no longer valid' });
    }

    if (invitation.expiresAt < new Date()) {
      return res.status(400).json({ message: 'Invitation has expired' });
    }

    // Get current user's email
    const currentUser = await User.findById(req.userId!).lean();

    if (!currentUser || normalizeEmail(currentUser.email) !== normalizeEmail(invitation.email)) {
      return res.status(403).json({ message: 'This invitation is not for you' });
    }

    // Claim the invitation atomically (only if still PENDING).
    const claimed = await TeamInvitation.findOneAndUpdate(
      { _id: invitationId, status: 'PENDING' },
      { $set: { status: 'DECLINED' } },
      { returnDocument: 'after' }
    ).lean();
    if (!claimed) {
      return res.status(400).json({ message: 'Invitation is no longer valid' });
    }

    // Mark the invitation notification as read so it stops being actionable.
    await Notification.updateMany(
      { teamInvitationId: invitationId },
      { $set: { isRead: true, readAt: new Date() } }
    );

    // Notify the inviter that the invitee declined.
    const team = await Team.findById(invitation.teamId).select('name').lean();
    await Notification.create({
      userId: invitation.invitedBy,
      type: 'SYSTEM' as const,
      title: 'Invitation declined',
      message: `${currentUser.name || currentUser.email} declined your invitation to join ${team?.name || 'the team'}.`,
    });

    log.info('Invitation declined', { userId: req.userId, invitationId });

    res.json({ message: 'Invitation declined' });
  })
);

// LEAD approves a pending member — membership becomes ACCEPTED
router.post(
  '/:teamId/members/:userId/approve',
  apiLimiter,
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { teamId, userId } = req.params as { teamId: string; userId: string };

    // Find the pending membership
    const pendingMember = await TeamMember.findOne({
      userId: new Types.ObjectId(userId),
      teamId: new Types.ObjectId(teamId),
    }).lean();

    if (!pendingMember || pendingMember.status !== 'PENDING') {
      return res.status(404).json({ message: 'Pending membership not found' });
    }

    // Tiered approval: target MEMBER → approver LEAD; target LEAD → approver
    // MANAGER of that team; target MANAGER → approver org ADMIN.
    const requesterMembership = await TeamMember.findOne({
      userId: new Types.ObjectId(req.userId!),
      teamId: new Types.ObjectId(teamId),
      status: 'ACCEPTED',
    }).lean();

    const canApprove: Record<string, string[]> = {
      LEAD: ['MEMBER'],
      MANAGER: ['MEMBER', 'LEAD'],
    };
    const requesterOrgRole = req.userOrg?.orgRole ?? null;

    // Resolve the team's organization (team → project → org) before the role
    // check so cross-org MANAGER approvals can be rejected.
    const team = await Team.findById(teamId).select('name projectId').lean();
    let orgId: string | null = null;
    if (team?.projectId) {
      const project = await Project.findById(team.projectId).select('organizationId').lean();
      orgId = project?.organizationId?.toString() ?? null;
    }

    if (pendingMember.role === 'MANAGER') {
      if (requesterOrgRole !== 'super_admin' && req.userOrg?.organizationId !== orgId) {
        return res.status(403).json({ message: 'Only a same-org organization admin can approve a manager' });
      }
    } else if (!requesterMembership || !canApprove[requesterMembership.role]?.includes(pendingMember.role)) {
      return res.status(403).json({
        message: `A ${requesterMembership?.role ?? 'non-member'} cannot approve a ${pendingMember.role}`,
      });
    }

    // Seat claim when the team belongs to an organization (team → project → org).
    // Personal teams (no project) skip all of this. The recount endpoint
    // counts users with organizationId + accountType='corporate', so linking
    // the user here keeps recount consistent with claims.
    let seatRefund = false;
    if (orgId) {
      const org = await Organization.findById(orgId).select('seatLimit seatsUsed').lean();
      if (!org) {
        return res.status(404).json({ message: 'Organization not found' });
      }

      // Refuse approval if the user already belongs to a different org.
      const targetUser = await User.findById(userId)
        .select('organizationId accountType orgRole')
        .lean();
      if (!targetUser) {
        return res.status(404).json({ message: 'User not found' });
      }
      const currentOrgId = targetUser.organizationId?.toString() ?? null;
      if (currentOrgId && currentOrgId !== orgId) {
        return res.status(403).json({
          message: 'User already belongs to a different organization',
        });
      }

      // Only claim a seat when the user isn't already corporate in this org.
      const alreadyCorporate = currentOrgId === orgId && targetUser.accountType === 'corporate';
      if (!alreadyCorporate) {
        const claimed = await Organization.findOneAndUpdate(
          { _id: orgId, seatsUsed: { $lt: org.seatLimit } },
          { $inc: { seatsUsed: 1 } }
        ).lean();
        if (!claimed) {
          return res.status(403).json({
            message: `Organization has reached its ${org.seatLimit} seat limit.`,
            code: 'SEAT_LIMIT_REACHED',
          });
        }
        seatRefund = true;
      }

      // Link the user to the org. Set orgRole only if null; mark enterprise.
      const update: Record<string, any> = {
        organizationId: orgId,
        accountType: 'corporate',
        hasEnterpriseProfile: true,
        activeProfile: 'corporate',
        subscriptionTier: 'ENTERPRISE',
      };
      if (!targetUser.orgRole) {
        update.orgRole = 'member';
      }
      const userUpdated = await User.findByIdAndUpdate(
        new Types.ObjectId(userId),
        { $set: update },
        { returnDocument: 'after' }
      ).lean();
      if (!userUpdated) {
        // Refund the seat if the user update failed.
        if (seatRefund) {
          await Organization.findByIdAndUpdate(orgId, { $inc: { seatsUsed: -1 } });
          seatRefund = false;
        }
        return res.status(404).json({ message: 'User not found' });
      }
    }

    // Approve the member — only a PENDING membership can be approved; refund
    // the seat if the claim misses (concurrent/duplicate approval).
    const updated = await TeamMember.findOneAndUpdate(
      { userId: new Types.ObjectId(userId), teamId: new Types.ObjectId(teamId), status: 'PENDING' },
      { $set: { status: 'ACCEPTED', acceptedAt: new Date() } },
      { returnDocument: 'after' }
    ).lean();

    if (!updated) {
      if (seatRefund && orgId) {
        await Organization.findByIdAndUpdate(orgId, { $inc: { seatsUsed: -1 } });
      }
      return res.status(404).json({ message: 'Pending membership not found' });
    }

    // Mark any pending invitations for this user+team as ACCEPTED so they
    // don't linger in the pending list.
    const inviterEmail = (await User.findById(new Types.ObjectId(userId)).select('email').lean())?.email;
    if (inviterEmail) {
      await TeamInvitation.updateMany(
        { email: inviterEmail, teamId: new Types.ObjectId(teamId), status: 'PENDING' },
        { $set: { status: 'ACCEPTED' } }
      );
    }

    // Notify the approved user (celebration popup fires on this notification).
    await Notification.create({
      userId: new Types.ObjectId(userId),
      type: 'SYSTEM' as const,
      title: 'Team membership approved',
      message: `You have been approved as a member of ${team?.name || 'the team'}.`,
    });

    log.info('Member approved', { userId: req.userId, approvedUserId: userId, teamId, role: pendingMember.role });

    res.json({
      member: {
        userId: updated?.userId.toString(),
        role: updated?.role,
        status: updated?.status,
        acceptedAt: updated?.acceptedAt?.toISOString(),
      },
      seatClaimed: seatRefund,
    });
  })
);

// LEAD rejects a pending member — membership is deleted
router.post(
  '/:teamId/members/:userId/reject',
  apiLimiter,
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { teamId, userId } = req.params as { teamId: string; userId: string };

    // Find the pending membership
    const pendingMember = await TeamMember.findOne({
      userId: new Types.ObjectId(userId),
      teamId: new Types.ObjectId(teamId),
    }).lean();

    if (!pendingMember || pendingMember.status !== 'PENDING') {
      return res.status(404).json({ message: 'Pending membership not found' });
    }

    // Mirror approval tiers: MEMBER → LEAD, LEAD → MANAGER, MANAGER → org admin.
    const requesterMembership = await TeamMember.findOne({
      userId: new Types.ObjectId(req.userId!),
      teamId: new Types.ObjectId(teamId),
      status: 'ACCEPTED',
    }).lean();

    const canReject: Record<string, string[]> = {
      LEAD: ['MEMBER'],
      MANAGER: ['MEMBER', 'LEAD'],
    };
    const requesterOrgRole = req.userOrg?.orgRole ?? null;
    if (pendingMember.role === 'MANAGER') {
      if (requesterOrgRole !== 'admin' && requesterOrgRole !== 'super_admin') {
        return res.status(403).json({ message: 'Only an organization admin can reject a manager' });
      }
    } else if (!requesterMembership || !canReject[requesterMembership.role]?.includes(pendingMember.role)) {
      return res.status(403).json({ message: `A ${requesterMembership?.role ?? 'non-member'} cannot reject a ${pendingMember.role}` });
    }

    // Delete the pending membership (reject)
    await TeamMember.findOneAndDelete({
      userId: new Types.ObjectId(userId),
      teamId: new Types.ObjectId(teamId),
    });

    // Clear the invitation so the user can be re-invited later. It may still
    // be ACCEPTED (from when they accepted the original invite), which would
    // otherwise block re-invite on the unique (email, teamId) index.
    const rejectedUser = await User.findById(userId).select('email').lean();
    if (rejectedUser?.email) {
      await TeamInvitation.deleteMany({
        teamId: new Types.ObjectId(teamId),
        email: rejectedUser.email,
      });
    }

    // Notify the rejected user
    const team = await Team.findById(teamId).select('name').lean();

    await Notification.create({
      userId: new Types.ObjectId(userId),
      type: 'SYSTEM' as const,
      title: 'Team membership declined',
      message: `Your request to join ${team?.name || 'the team'} was declined by the team lead.`,
    });

    log.info('LEAD rejected user', { userId: req.userId, rejectedUserId: userId, teamId });

    res.json({ message: 'Member rejected' });
  })
);

// Get pending members for a team (LEAD-only)
router.get(
  '/:teamId/pending-members',
  apiLimiter,
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { teamId } = req.params as { teamId: string };

    // Check requester is a LEAD of this team
    const requesterMembership = await TeamMember.findOne({
      userId: new Types.ObjectId(req.userId!),
      teamId: new Types.ObjectId(teamId),
      status: 'ACCEPTED',
    }).lean();

    if (!requesterMembership || requesterMembership.role !== 'LEAD') {
      return res.status(403).json({ message: 'Only team leads can view pending members' });
    }

    const pendingMembers = await TeamMember.find({
      teamId: new Types.ObjectId(teamId),
      status: 'PENDING',
    })
      .populate('userId', 'name email')
      .lean() as any[];

    res.json({
      pendingMembers: pendingMembers.map((pm) => ({
        userId: pm.userId._id?.toString() || pm.userId.toString(),
        name: pm.userId.name || '',
        email: pm.userId.email || '',
        role: pm.role,
        invitedAt: pm.invitedAt?.toISOString(),
      })),
    });
  })
);

// Change a team member's role (team leaders/managers)
router.patch(
  '/:teamId/members/:userId',
  apiLimiter,
  authenticate,
  validate(updateMemberRoleSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { teamId, userId } = req.params as { teamId: string; userId: string };
    const { role } = req.body as z.infer<typeof updateMemberRoleSchema>;

    const requesterMembership = await TeamMember.findOne({
      userId: new Types.ObjectId(req.userId!),
      teamId: new Types.ObjectId(teamId),
      status: 'ACCEPTED',
    }).lean();

    if (!requesterMembership || (requesterMembership.role !== 'LEAD' && requesterMembership.role !== 'MANAGER')) {
      return res.status(403).json({ message: 'Only team leaders can update member roles' });
    }

    // Prevent changing manager role
    const teamMember = await TeamMember.findOne({
      userId: new Types.ObjectId(userId),
      teamId: new Types.ObjectId(teamId),
    }).lean();

    if (!teamMember) {
      return res.status(404).json({ message: 'Team member not found' });
    }

    if (teamMember.role === 'MANAGER') {
      return res.status(400).json({ message: 'Cannot change manager role' });
    }

    if (teamMember.userId.toString() === req.userId!) {
      return res.status(400).json({ message: 'Cannot change your own role from this endpoint' });
    }

    // Only the lead may demote a lead or promote someone to lead
    if (teamMember.role === 'LEAD' && requesterMembership.role !== 'LEAD') {
      return res.status(403).json({ message: 'Only the team lead can change the lead role' });
    }
    if (role === 'LEAD' && requesterMembership.role !== 'LEAD') {
      return res.status(403).json({ message: 'Only the team lead can promote to lead' });
    }

    const updated = await TeamMember.findOneAndUpdate(
      { userId: new Types.ObjectId(userId), teamId: new Types.ObjectId(teamId) },
      { $set: { role } },
      { returnDocument: 'after' }
    ).lean();

    log.info('User role updated', { userId, role, teamId });

    res.json({
      userId: updated?.userId.toString(),
      role: updated?.role,
      updatedAt: updated?.updatedAt.toISOString(),
    });
  })
);

// Update member profile details (name/email) for team leaders.
router.patch(
  '/:teamId/members/:userId/profile',
  apiLimiter,
  authenticate,
  validate(updateMemberProfileSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { teamId, userId } = req.params as { teamId: string; userId: string };
    const { name, email } = req.body as z.infer<typeof updateMemberProfileSchema>;

    const requesterMembership = await TeamMember.findOne({
      userId: new Types.ObjectId(req.userId!),
      teamId: new Types.ObjectId(teamId),
      status: 'ACCEPTED',
    }).lean();

    if (!requesterMembership || (requesterMembership.role !== 'LEAD' && requesterMembership.role !== 'MANAGER')) {
      return res.status(403).json({ message: 'Only team leaders can update member details' });
    }

    const targetMembership = await TeamMember.findOne({
      userId: new Types.ObjectId(userId),
      teamId: new Types.ObjectId(teamId),
      status: 'ACCEPTED',
    }).lean();

    if (!targetMembership) {
      return res.status(404).json({ message: 'Team member not found' });
    }

    // Only MEMBER accounts can be edited from a team — never other LEADs,
    // MANAGERs, or org-level accounts (a team role must not become account takeover).
    if (targetMembership.role !== 'MEMBER') {
      return res.status(403).json({ message: 'Can only edit team member profiles' });
    }

    // Profile edits touch the global account: keep them inside the org
    const targetAccount = await User.findById(userId)
      .select('email organizationId orgRole accountType')
      .lean();
    if (!targetAccount) {
      return res.status(404).json({ message: 'User not found' });
    }
    const requesterOrg = req.userOrg?.organizationId?.toString() ?? null;
    const targetOrg = targetAccount.organizationId?.toString() ?? null;
    if (requesterOrg !== targetOrg) {
      return res.status(403).json({ message: 'Member belongs to a different organization' });
    }

    // Org-level accounts are managed at the organization level, not by a team.
    if (targetAccount.orgRole || targetAccount.accountType === 'corporate') {
      return res.status(403).json({ message: 'Org-level accounts cannot be edited from a team' });
    }

    const data: Record<string, string> = {};

    if (typeof name === 'string' && name.trim()) {
      data.name = name.trim();
    }

    if (typeof email === 'string' && email.trim()) {
      const normalized = normalizeEmail(email);
      if (normalized !== normalizeEmail(targetAccount.email)) {
        // Changing the login identity is lead-only (a manager could otherwise
        // redirect a member's account to an address they control), and the
        // address must be unused so a typo can't collide with someone else.
        if (requesterMembership.role !== 'LEAD') {
          return res.status(403).json({ message: 'Only the team lead can change a member\'s email' });
        }
        const taken = await User.findOne(emailQueryFilter(normalized)).lean();
        if (taken && taken._id.toString() !== userId) {
          return res.status(409).json({ message: 'Email already in use' });
        }
        data.email = normalized;
      }
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({ message: 'No profile changes provided' });
    }

    // Changing the login email is an identity change — force re-auth so it
    // can't be silently combined with a password reset to take over the account.
    const setData: Record<string, any> = { ...data };
    if (data.email) {
      setData.forcePasswordChange = true;
    }

    const updatedUser = await User.findByIdAndUpdate(userId, { $set: setData }, { returnDocument: 'after' })
      .select('name email updatedAt')
      .lean();

    if (!updatedUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      member: {
        userId: updatedUser._id.toString(),
        name: updatedUser.name,
        email: updatedUser.email,
        updatedAt: updatedUser.updatedAt.toISOString(),
      },
    });
  })
);

// Reset member credentials and return a one-time temporary password.
router.post(
  '/:teamId/members/:userId/credentials/reset',
  apiLimiter,
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { teamId, userId } = req.params as { teamId: string; userId: string };

    const requesterMembership = await TeamMember.findOne({
      userId: new Types.ObjectId(req.userId!),
      teamId: new Types.ObjectId(teamId),
      status: 'ACCEPTED',
    }).lean();

    if (!requesterMembership || (requesterMembership.role !== 'LEAD' && requesterMembership.role !== 'MANAGER')) {
      return res.status(403).json({ message: 'Only team leaders can reset member credentials' });
    }

    const targetMembership = await TeamMember.findOne({
      userId: new Types.ObjectId(userId),
      teamId: new Types.ObjectId(teamId),
    }).lean();

    if (!targetMembership) {
      return res.status(404).json({ message: 'Team member not found' });
    }

    if (targetMembership.role !== 'MEMBER') {
      return res.status(400).json({ message: 'Only MEMBER credentials can be reset from this endpoint' });
    }

    // A team role must not reset a privileged account — org-level users are
    // outside the team's authority (prevents team manager → org admin takeover).
    const targetUser = await User.findById(userId)
      .select('email name orgRole accountType')
      .lean();
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (targetUser.orgRole || targetUser.accountType === 'corporate') {
      return res.status(403).json({
        message: 'This account is managed at the organization level and cannot be reset from a team',
      });
    }

    const temporaryPassword = generateTemporaryPassword();
    const { salt, hashedPassword } = await hashPassword(temporaryPassword);

    // Revoke all existing sessions, bump tokenVersion, and force a password
    // change so the temporary password isn't permanently valid.
    await RefreshToken.deleteMany({ userId: userId as any });

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        $set: { hashedPassword, passwordSalt: salt, isActive: true, forcePasswordChange: true },
        $inc: { tokenVersion: 1 },
      },
      { returnDocument: 'after' }
    )
      .select('email name')
      .lean();

    if (!updatedUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      credentials: {
        email: updatedUser.email,
        temporaryPassword,
      },
      member: {
        userId,
        name: updatedUser.name,
      },
      message: 'Credentials reset. Share the temporary password securely.',
    });
  })
);

// Remove a member from a team (MANAGER can remove, LEAD can only remove MEMBERS)
router.delete(
  '/:teamId/members/:userId',
  apiLimiter,
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { teamId, userId } = req.params as { teamId: string; userId: string };

    // Check if requester is member of this team - always verify from DB instead of JWT
    const requesterMembership = await TeamMember.findOne({
      userId: new Types.ObjectId(req.userId!),
      teamId: new Types.ObjectId(teamId),
      status: 'ACCEPTED',
    }).lean();

    if (!requesterMembership) {
      return res.status(403).json({ message: 'Not a member of this team' });
    }

    // Only MANAGER and LEAD can remove members, MEMBER cannot
    if (requesterMembership.role === 'MEMBER') {
      return res.status(403).json({ message: 'Only managers and team leads can remove members' });
    }

    // Prevent removing the last manager / lead — never leave a team without a leader.
    const targetMembership = await TeamMember.findOne({
      userId: new Types.ObjectId(userId),
      teamId: new Types.ObjectId(teamId),
      status: 'ACCEPTED',
    }).lean();

    if (!targetMembership) {
      return res.status(404).json({ message: 'Team member not found' });
    }

    // LEAD can only remove MEMBER role users
    if (requesterMembership.role === 'LEAD' && targetMembership.role !== 'MEMBER') {
      return res.status(403).json({ message: 'LEAD can only remove MEMBER role users' });
    }

    if (targetMembership.role === 'LEAD' || targetMembership.role === 'MANAGER') {
      const remainingLeaders = await TeamMember.countDocuments({
        teamId: new Types.ObjectId(teamId),
        status: 'ACCEPTED',
        role: { $in: ['LEAD', 'MANAGER'] },
        _id: { $ne: targetMembership._id },
      });
      if (remainingLeaders === 0) {
        return res.status(403).json({ message: 'Cannot remove the last team leader' });
      }
    }

    await TeamMember.findOneAndDelete({
      userId: new Types.ObjectId(userId),
      teamId: new Types.ObjectId(teamId),
    });

    log.info('User removed from team', { userId, teamId });

    res.json({ message: 'Member removed successfully' });
  })
);

// Delete a team created by the current user or a team leader/manager with access.
router.delete('/:teamId', apiLimiter, authenticate, asyncHandler(async (req: AuthRequest, res: Response) => {
  const { teamId } = req.params as { teamId: string };

  const requesterMembership = await TeamMember.findOne({
    userId: new Types.ObjectId(req.userId!),
    teamId: new Types.ObjectId(teamId),
    status: 'ACCEPTED',
  }).lean();

  const team = await Team.findById(teamId).select('projectId').lean();

  if (!team || !requesterMembership) {
    return res.status(404).json({ message: 'Team not found' });
  }

  const canDeleteTeam =
    requesterMembership.role === 'MANAGER' ||
    requesterMembership.role === 'LEAD';

  if (!canDeleteTeam) {
    return res.status(403).json({ message: 'Only team owners or leaders can delete a team' });
  }

  // Remove associated rows so former members aren't left with orphaned references.
  await Promise.all([
    TeamMember.deleteMany({ teamId: new Types.ObjectId(teamId) }),
    TeamInvitation.deleteMany({ teamId: new Types.ObjectId(teamId) }),
    TeamChatMessage.deleteMany({ teamId: new Types.ObjectId(teamId) }),
  ]);

  await Team.findByIdAndDelete(teamId);

  log.info('Team deleted', { teamId, userId: req.userId });

  res.json({ message: 'Team deleted successfully' });
}));

export default router;
