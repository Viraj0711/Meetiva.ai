import { AppError } from './errors';
import User from '../models/User';
import { Types } from 'mongoose';

// ── Tier limits ────────────────────────────────────────────────────────────

const MONTHLY_MEETING_LIMITS: Record<string, number> = {
  FREE: 5,
  TEAM: 15,
  ENTERPRISE: 999_999,
};

const TIERS_REQUIRING_SUBSCRIPTION = ['TEAM', 'ENTERPRISE'];

// ── Helpers ────────────────────────────────────────────────────────────────

/**
 * Check if a user has an active subscription.
 * TEAM and ENTERPRISE tiers are considered active. FREE is not.
 */
export const hasActiveSubscription = (tier: string, expiresAt?: Date | null): boolean => {
  if (tier === 'TEAM' || tier === 'ENTERPRISE') {
    // If the subscription has an expiry, check it hasn't passed
    if (expiresAt && expiresAt < new Date()) {
      return false;
    }
    return true;
  }
  return false;
};

/**
 * Ensure the user's meeting count is reset if a new month has started.
 * Returns the (possibly updated) user record.
 */
export const ensureMeetingCountReset = async (userId: string): Promise<{
  meetingCountThisMonth: number;
  subscriptionTier: string;
  subscriptionExpiresAt: Date | null;
}> => {
  const user = await User.findById(userId)
    .select('meetingCountThisMonth meetingCountResetAt subscriptionTier subscriptionExpiresAt')
    .lean();

  if (!user) {
    throw new AppError(404, 'User not found');
  }

  const now = new Date();
  const resetAt = user.meetingCountResetAt;

  // Reset if: never reset, or the reset was in a different month
  if (
    !resetAt ||
    resetAt.getFullYear() < now.getFullYear() ||
    resetAt.getMonth() < now.getMonth()
  ) {
    const updated = await User.findByIdAndUpdate(
      userId,
      {
        $set: { meetingCountThisMonth: 0, meetingCountResetAt: now },
      },
      { returnDocument: 'after' }
    )
      .select('meetingCountThisMonth subscriptionTier subscriptionExpiresAt')
      .lean();

    if (!updated) throw new AppError(404, 'User not found after update');

    return {
      meetingCountThisMonth: updated.meetingCountThisMonth,
      subscriptionTier: updated.subscriptionTier,
      subscriptionExpiresAt: updated.subscriptionExpiresAt,
    };
  }

  return {
    meetingCountThisMonth: user.meetingCountThisMonth,
    subscriptionTier: user.subscriptionTier,
    subscriptionExpiresAt: user.subscriptionExpiresAt,
  };
};

/**
 * Check if the user can upload another meeting this month, claiming one
 * credit atomically. Throws an AppError if the limit is reached.
 *
 * The claim is a conditional $inc — a plain check-then-increment lets two
 * concurrent uploads both pass the check and exceed the limit. Callers must
 * call refundMeetingCredit if their follow-up write fails.
 */
export const checkMeetingCredits = async (userId: string): Promise<void> => {
  const { meetingCountThisMonth, subscriptionTier, subscriptionExpiresAt } =
    await ensureMeetingCountReset(userId);

  const limit = MONTHLY_MEETING_LIMITS[subscriptionTier] ?? 5;
  const isSubscribed = hasActiveSubscription(subscriptionTier, subscriptionExpiresAt);

  if (isSubscribed) {
    await User.findByIdAndUpdate(userId, { $inc: { meetingCountThisMonth: 1 } });
    return;
  }

  const claimed = await User.findOneAndUpdate(
    { _id: new Types.ObjectId(userId), meetingCountThisMonth: { $lt: limit } },
    { $inc: { meetingCountThisMonth: 1 } }
  ).lean();

  if (!claimed) {
    throw new AppError(
      403,
      `You've used all ${limit} meetings this month. Upgrade to TEAM for 15 meetings/month.`,
      'MEETING_LIMIT_REACHED'
    );
  }
};

/**
 * Return a credit claimed by checkMeetingCredits when the follow-up write failed.
 */
export const refundMeetingCredit = async (userId: string): Promise<void> => {
  await User.findByIdAndUpdate(userId, {
    $inc: { meetingCountThisMonth: -1 },
  });
};

/**
 * Require an active subscription. Call this at the start of any route handler
 * that should be gated behind a paid tier.
 *
 * Throws an AppError if the user doesn't have an active subscription.
 */
export const requireSubscription = async (userId: string): Promise<void> => {
  const user = await User.findById(userId)
    .select('subscriptionTier subscriptionExpiresAt')
    .lean();

  if (!user) {
    throw new AppError(404, 'User not found');
  }

  if (!hasActiveSubscription(user.subscriptionTier, user.subscriptionExpiresAt)) {
    throw new AppError(403,
      'A paid subscription is required for this action. Upgrade to TEAM or ENTERPRISE.'
    );
  }
};
