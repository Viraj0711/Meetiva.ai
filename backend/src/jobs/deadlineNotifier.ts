import type { NotificationType } from '../lib/shared';
import Task from '../models/ActionItem';
import Notification from '../models/Notification';
import mongoose from 'mongoose';
import nodemailer from 'nodemailer';
import { createLogger } from '../lib/logger';

const log = createLogger('meetiva:deadline');

const ONE_HOUR_MS = 60 * 60 * 1000;
let timer: NodeJS.Timeout | null = null;

const createInAppReminderNotifications = async () => {
  const now = new Date();
  const upcomingWindow = new Date(now.getTime() + 24 * ONE_HOUR_MS);

  const dueSoonItems = await Task.find({
    status: { $in: ['pending', 'in_progress'] },
    dueDate: {
      $gte: now,
      $lte: upcomingWindow,
    },
    reminderSentAt: null,
  })
    .populate('meetingId', 'title')
    .populate('userId', 'name email')
    .lean() as any[];

  if (dueSoonItems.length === 0) {
    return;
  }

  await Notification.insertMany(
    dueSoonItems.map((item) => ({
      userId: item.userId._id || item.userId,
      taskId: item._id,
      type: 'DEADLINE_REMINDER' as const satisfies NotificationType,
      channel: 'in_app',
      title: 'Deadline approaching in 24 hours',
      message: `${item.title} from meeting "${(item.meetingId as any)?.title || 'Unknown'}" is due by ${item.dueDate ? item.dueDate.toISOString() : 'soon'}.`,
    }))
  );

  await Task.updateMany(
    { _id: { $in: dueSoonItems.map((item) => item._id) } },
    { $set: { reminderSentAt: now } }
  );

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD) {
    const smtpUser = process.env.SMTP_USER;
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_PORT === '465',
      auth: {
        user: smtpUser,
        pass: process.env.SMTP_PASSWORD,
      },
    } as Parameters<typeof nodemailer.createTransport>[0]);

    for (const item of dueSoonItems) {
      const email = (item.userId as any)?.email;
      if (!email) {
        continue;
      }
      const meetingTitle = (item.meetingId as any)?.title || 'Unknown';
      const dueAt = item.dueDate ? item.dueDate.toISOString() : 'soon';
      try {
        await transporter.sendMail({
          from: process.env.EMAIL_FROM || smtpUser || 'noreply@meetiva.ai',
          to: email,
          subject: `Deadline reminder: ${item.title}`,
          text: `Hi ${(item.userId as any)?.name || 'there'},\n\n"${item.title}" from meeting "${meetingTitle}" is due by ${dueAt}.\n\n— Meetiva`,
        });
        log.info('Deadline reminder sent', { email });
      } catch (error) {
        log.warn('Failed to send deadline reminder email', {
          email,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
  }
};

export const runDeadlineReminderSweep = async () => {
  try {
    await createInAppReminderNotifications();
  } catch (error) {
    log.error('Deadline notifier sweep failed', {
      error: error instanceof Error ? error.message : String(error),
    });
  }
};

export const startDeadlineNotifier = async () => {
  try {
    await runDeadlineReminderSweep();
  } catch (error) {
    log.warn('Initial deadline notifier sweep skipped (db may be unavailable)');
  }

  if (timer) {
    clearInterval(timer);
  }

  timer = setInterval(() => {
    void runDeadlineReminderSweep();
  }, ONE_HOUR_MS);

  log.info('Starting deadline job', { schedule: 'every 1h' });
};

export const stopDeadlineNotifier = () => {
  if (timer) {
    clearInterval(timer);
    timer = null;
    log.info('Deadline notifier stopped');
  }
};
