import React, { useEffect, useState } from 'react';
import { Card } from '@/components/ui/Card';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { useAppSelector } from '@/store/hooks';
import { selectIsManagerOrLead, selectUserTeams } from '@/store/selectors/authSelectors';
import { meetingService, taskService } from '@/services';
import { Meeting, Task, MeetingStats } from '@/types';
import { formatDate } from '@/utils';
import AnimatedList from '@/components/AnimatedList';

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
          <h1 className="font-medium text-lg">Team Report</h1>
        </div>
        <Card className="p-6 text-center">
          <p className="text-sm text-muted-foreground">You do not have permission to view team reports.</p>
          <p className="text-xs text-muted-foreground mt-2">Only managers and project leads can access this page.</p>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const teamMembersMap = new Map<string, TeamMemberStats>();

  meetings.forEach((meeting) => {
    const userId = meeting.userId;
    if (!userId) return;
    if (!teamMembersMap.has(userId)) {
      teamMembersMap.set(userId, {
        userId,
        name: meeting.userId,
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

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-8">
      <div>
        <h1 className="font-medium text-lg">Team Report</h1>
        <p className="mt-2 text-sm text-muted-foreground">View and monitor your team's work progress.</p>
      </div>

      {error && (
        <Card className="p-6">
          <p className="text-sm text-destructive">{error}</p>
        </Card>
      )}

      {stats && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="p-6">
            <p className="text-sm text-muted-foreground">Total meetings</p>
            <div className="mt-2 text-2xl font-medium text-foreground">{stats.totalMeetings}</div>
            <p className="text-xs text-muted-foreground mt-2">{stats.completedMeetings} completed</p>
          </Card>
          <Card className="p-6">
            <p className="text-sm text-muted-foreground">Team members</p>
            <div className="mt-2 text-2xl font-medium text-foreground">{teamMembers.length}</div>
            <p className="text-xs text-muted-foreground mt-2">{userTeams.length} team(s)</p>
          </Card>
          <Card className="p-6">
            <p className="text-sm text-muted-foreground">Avg meeting duration</p>
            <div className="mt-2 text-2xl font-medium text-foreground">{stats.avgDuration}m</div>
            <p className="text-xs text-muted-foreground mt-2">Per meeting</p>
          </Card>
          <Card className="p-6">
            <p className="text-sm text-muted-foreground">Avg tasks per meeting</p>
            <div className="mt-2 text-2xl font-medium text-foreground">{stats.avgTasks}</div>
            <p className="text-xs text-muted-foreground mt-2">Tasks per meeting</p>
          </Card>
        </div>
      )}

      {stats?.topParticipants && stats.topParticipants.length > 0 && (
        <Card className="p-6">
          <h2 className="font-medium text-base mb-4">Top participants</h2>
          <AnimatedList
            items={stats.topParticipants.map((participant, index) => ({
              id: String(index),
              icon: <span className="text-sm font-medium text-muted-foreground">{index + 1}</span>,
              title: participant.name,
              meta: `${participant.meetingCount} meetings`,
            }))}
          />
        </Card>
      )}

      <div>
        <h2 className="font-medium text-base mb-4">Team members performance</h2>
        <div className="grid gap-6">
          {teamMembers.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-sm text-muted-foreground">No team member data available yet.</p>
            </Card>
          ) : (
            teamMembers.map((member) => (
              <Card key={member.userId} className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-medium text-sm">{member.name}</h3>
                    <p className="text-xs text-muted-foreground mt-1">ID: {member.userId}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">{member.totalMeetings} meetings</p>
                    <p className="text-sm text-muted-foreground">{member.totalTasks} tasks</p>
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-4 mb-4">
                  <div className="p-3 rounded-lg bg-muted">
                    <p className="text-xs text-muted-foreground">Completed</p>
                    <p className="text-xl font-medium text-foreground">{member.completedTasks}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-muted">
                    <p className="text-xs text-muted-foreground">In progress</p>
                    <p className="text-xl font-medium text-foreground">{member.inProgressTasks}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-muted">
                    <p className="text-xs text-muted-foreground">Pending</p>
                    <p className="text-xl font-medium text-foreground">{member.pendingTasks}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-muted">
                    <p className="text-xs text-muted-foreground">Completion rate</p>
                    <p className="text-xl font-medium text-foreground">
                      {member.totalTasks > 0
                        ? Math.round((member.completedTasks / member.totalTasks) * 100)
                        : 0}%
                    </p>
                  </div>
                </div>
                {member.recentTasks.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">Recent tasks</p>
                    <div className="space-y-2">
                      {member.recentTasks.map((task) => (
                        <div key={task.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-foreground truncate">{task.title}</p>
                          </div>
                          <span className={`text-[10px] font-medium border rounded-full px-2 py-0.5 ${
                            task.status === 'completed' ? 'bg-success/10 text-success' :
                            task.status === 'in_progress' ? 'bg-warning/10 text-warning' :
                            'bg-muted text-muted-foreground'
                          }`}>
                            {task.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {member.recentMeetings.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-border">
                    <p className="text-xs font-medium text-muted-foreground mb-2">Recent meetings</p>
                    <div className="space-y-2">
                      {member.recentMeetings.map((meeting) => (
                        <div key={meeting.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-foreground truncate">{meeting.title}</p>
                            <p className="text-[10px] text-muted-foreground">{formatDate(meeting.createdAt)}</p>
                          </div>
                          <span className={`text-[10px] font-medium border rounded-full px-2 py-0.5 bg-muted text-muted-foreground`}>
                            {meeting.status}
                          </span>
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
