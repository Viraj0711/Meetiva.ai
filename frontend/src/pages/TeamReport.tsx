import React, { useEffect, useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { useAppSelector } from '@/store/hooks';
import { selectIsManagerOrLead, selectUserTeams } from '@/store/selectors/authSelectors';
import { meetingService, taskService } from '@/services';
import { Meeting, Task, MeetingStats } from '@/types';
import { formatDate } from '@/utils';

interface TeamMemberStats {
  userId: string;
  name: string;
  totalMeetings: number;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  inProgressTasks: number;
  recentMeetings: Meeting[];
  recentTasks: Task[];
}

const TeamReport: React.FC = () => {
  const isManagerOrLead = useAppSelector(selectIsManagerOrLead);
  const userTeams = useAppSelector(selectUserTeams);
  const activeTeamId = useAppSelector((state) => state.workspace.activeTeamId);

  const [stats, setStats] = useState<MeetingStats | null>(null);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isManagerOrLead) {
      setError('You do not have permission to view team reports. Only managers and leads can access this page.');
      setLoading(false);
      return;
    }

    loadTeamData();
  }, [isManagerOrLead, activeTeamId]);

  const loadTeamData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch stats, meetings, and tasks
      const [statsData, meetingsData, tasksData] = await Promise.all([
        meetingService.getMeetingStats(activeTeamId ?? undefined),
        meetingService.getMeetings({ limit: 100, teamId: activeTeamId ?? undefined }),
        taskService.getTasks({ limit: 100, teamId: activeTeamId ?? undefined }),
      ]);

      setStats(statsData);
      setMeetings(meetingsData.data || []);
      setTasks(tasksData.data || []);
    } catch (err) {
      console.error('Failed to load team data:', err);
      setError('Failed to load team report data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isManagerOrLead) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Team Report</h1>
        </div>
        <Card className="p-8 text-center">
          <p className="text-foreground/60">
            You do not have permission to view team reports.
          </p>
          <p className="text-sm text-foreground/40 mt-2">
            Only managers and project leads can access this page.
          </p>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  // Calculate team member statistics
  const teamMembersMap = new Map<string, TeamMemberStats>();

  meetings.forEach((meeting) => {
    const userId = meeting.userId;
    if (!userId) return;
    if (!teamMembersMap.has(userId)) {
      teamMembersMap.set(userId, {
        userId,
        name: meeting.userId, // Will be updated with actual name if available
        totalMeetings: 0,
        totalTasks: 0,
        completedTasks: 0,
        pendingTasks: 0,
        inProgressTasks: 0,
        recentMeetings: [],
        recentTasks: [],
      });
    }

    const member = teamMembersMap.get(userId)!;
    member.totalMeetings += 1;
    if (member.recentMeetings.length < 3) {
      member.recentMeetings.push(meeting);
    }
  });

  tasks.forEach((item) => {
    const userId = item.userId;
    if (!userId) return;
    if (!teamMembersMap.has(userId)) {
      teamMembersMap.set(userId, {
        userId,
        name: userId,
        totalMeetings: 0,
        totalTasks: 0,
        completedTasks: 0,
        pendingTasks: 0,
        inProgressTasks: 0,
        recentMeetings: [],
        recentTasks: [],
      });
    }

    const member = teamMembersMap.get(userId)!;
    member.totalTasks += 1;

    if (item.status === 'completed') {
      member.completedTasks += 1;
    } else if (item.status === 'in_progress') {
      member.inProgressTasks += 1;
    } else if (item.status === 'pending') {
      member.pendingTasks += 1;
    }

    if (member.recentTasks.length < 3) {
      member.recentTasks.push(item);
    }
  });

  const teamMembers = Array.from(teamMembersMap.values()).sort(
    (a, b) => b.totalMeetings - a.totalMeetings || b.totalTasks - a.totalTasks
  );

  const getTaskStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'default';
      case 'in_progress':
        return 'secondary';
      case 'pending':
        return 'outline';
      case 'cancelled':
        return 'destructive';
      default:
        return 'default';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Team Report</h1>
        <p className="mt-2 text-foreground/60">
          View and monitor your team's work progress
        </p>
      </div>

      {error && (
        <Card className="p-4 bg-destructive/10 border border-destructive/20">
          <p className="text-destructive">{error}</p>
        </Card>
      )}

      {/* Team Statistics */}
      {stats && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="p-6">
            <div className="text-sm font-medium text-foreground/50">Total Meetings</div>
            <div className="text-3xl font-bold text-foreground mt-2">
              {stats.totalMeetings}
            </div>
            <p className="text-xs text-foreground/40 mt-2">
              {stats.completedMeetings} completed
            </p>
          </Card>

          <Card className="p-6">
            <div className="text-sm font-medium text-foreground/50">Total Team Members</div>
            <div className="text-3xl font-bold text-foreground mt-2">
              {teamMembers.length}
            </div>
            <p className="text-xs text-foreground/40 mt-2">
              {userTeams.length} team(s)
            </p>
          </Card>

          <Card className="p-6">
            <div className="text-sm font-medium text-foreground/50">Avg Meeting Duration</div>
            <div className="text-3xl font-bold text-foreground mt-2">
              {stats.avgDuration}m
            </div>
            <p className="text-xs text-foreground/40 mt-2">
              Per meeting
            </p>
          </Card>

          <Card className="p-6">
            <div className="text-sm font-medium text-foreground/50">Avg Tasks/Meeting</div>
            <div className="text-3xl font-bold text-foreground mt-2">
              {stats.avgTasks}
            </div>
            <p className="text-xs text-foreground/40 mt-2">
              Tasks per meeting
            </p>
          </Card>
        </div>
      )}

      {/* Top Participants */}
      {stats?.topParticipants && stats.topParticipants.length > 0 && (
        <Card className="p-6">
          <h2 className="text-xl font-semibold text-foreground mb-4">
            Top Participants
          </h2>
          <div className="space-y-3">
            {stats.topParticipants.map((participant, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-muted/30 text-cyan-300 flex items-center justify-center text-sm font-bold text-cyan-300">
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">
                      {participant.name}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-foreground">
                    {participant.meetingCount} meetings
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Team Members List */}
      <div>
        <h2 className="text-xl font-semibold text-foreground mb-4">
          Team Members Performance
        </h2>
        <div className="grid gap-6">
          {teamMembers.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-foreground/60">
                No team member data available yet.
              </p>
            </Card>
          ) : (
            teamMembers.map((member) => (
              <Card key={member.userId} className="p-6">
                {/* Member Header */}
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">
                      {member.name}
                    </h3>
                    <p className="text-xs text-foreground/40 mt-1">
                      ID: {member.userId}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-foreground/60">
                      {member.totalMeetings} meetings
                    </p>
                    <p className="text-sm text-foreground/60">
                      {member.totalTasks} tasks
                    </p>
                  </div>
                </div>

                {/* Task Status Overview */}
                <div className="grid gap-4 md:grid-cols-4 mb-4">
                  <div className="bg-muted/50 border border-border rounded-lg p-3">
                    <p className="text-xs text-foreground/50">Completed</p>
                    <p className="text-2xl font-bold text-cyan-300">
                      {member.completedTasks}
                    </p>
                  </div>
                  <div className="bg-muted/50 border border-border rounded-lg p-3">
                    <p className="text-xs text-foreground/50">In Progress</p>
                    <p className="text-2xl font-bold text-violet-300">
                      {member.inProgressTasks}
                    </p>
                  </div>
                  <div className="bg-muted/50 border border-border rounded-lg p-3">
                    <p className="text-xs text-foreground/50">Pending</p>
                    <p className="text-2xl font-bold text-amber-300">
                      {member.pendingTasks}
                    </p>
                  </div>
                  <div className="bg-muted/50 border border-border rounded-lg p-3">
                    <p className="text-xs text-foreground/50">Completion Rate</p>
                    <p className="text-2xl font-bold text-foreground/70">
                      {member.totalTasks > 0
                        ? Math.round((member.completedTasks / member.totalTasks) * 100)
                        : 0}
                      %
                    </p>
                  </div>
                </div>

                {/* Recent Tasks */}
                {member.recentTasks.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-foreground/60 mb-2">
                      Recent Tasks
                    </p>
                    <div className="space-y-2">
                      {member.recentTasks.map((task) => (
                        <div
                          key={task.id}
                          className="flex items-center justify-between p-2 bg-muted/50 border border-border rounded"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-foreground truncate">
                              {task.title}
                            </p>
                          </div>
                          <Badge variant={getTaskStatusColor(task.status)} className="ml-2 whitespace-nowrap">
                            {task.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recent Meetings */}
                {member.recentMeetings.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-border">
                    <p className="text-sm font-medium text-foreground/60 mb-2">
                      Recent Meetings
                    </p>
                    <div className="space-y-2">
                      {member.recentMeetings.map((meeting) => (
                        <div
                          key={meeting.id}
                          className="flex items-center justify-between p-2 bg-muted/50 border border-border rounded"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-foreground truncate">
                              {meeting.title}
                            </p>
                            <p className="text-xs text-foreground/40">
                              {formatDate(meeting.createdAt)}
                            </p>
                          </div>
                          <Badge variant="outline" className="ml-2 whitespace-nowrap">
                            {meeting.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default TeamReport;



