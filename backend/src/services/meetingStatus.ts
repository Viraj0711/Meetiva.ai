import Meeting from '../models/Meeting';
import Task from '../models/ActionItem';
import { Types } from 'mongoose';

export const syncMeetingStatusFromTasks = async (meetingId: string): Promise<void> => {
  const [meeting, totalTasks, incompleteTasks] = await Promise.all([
    Meeting.findById(meetingId)
      .select('completedAt status')
      .lean(),
    Task.countDocuments({ meetingId: new Types.ObjectId(meetingId) }),
    Task.countDocuments({
      meetingId: new Types.ObjectId(meetingId),
      status: { $ne: 'completed' },
    }),
  ]);

  if (!meeting) {
    return;
  }

  // Only sync between pending and completed — never clobber an explicit
  // status (e.g. 'failed') set by the user or the analysis pipeline.
  if (meeting.status !== 'pending' && meeting.status !== 'completed') {
    return;
  }

  const shouldBeCompleted = totalTasks > 0 && incompleteTasks === 0;

  await Meeting.findByIdAndUpdate(meetingId, {
    $set: {
      status: shouldBeCompleted ? 'completed' : 'pending',
      completedAt: shouldBeCompleted ? (meeting.completedAt ?? new Date()) : null,
    },
  });
};
