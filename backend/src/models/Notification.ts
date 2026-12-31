import mongoose, { Schema, Document, Types } from 'mongoose';
import type { NotificationType } from '../lib/shared';

export interface INotification extends Document {
  userId: Types.ObjectId;
  taskId?: Types.ObjectId | null;
  teamInvitationId?: Types.ObjectId | null;
  type: NotificationType;
  title: string;
  message: string;
  channel: string;
  isRead: boolean;
  readAt?: Date | null;
  createdAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    taskId: { type: Schema.Types.ObjectId, ref: 'ActionItem', default: null },
    teamInvitationId: { type: Schema.Types.ObjectId, ref: 'TeamInvitation', default: null },
    type: {
      type: String,
      enum: ['DEADLINE_REMINDER', 'SYSTEM'],
      default: 'SYSTEM',
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    channel: { type: String, default: 'in_app' },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: 'notifications' }
);

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ taskId: 1 });

export default mongoose.model<INotification>('Notification', notificationSchema);
