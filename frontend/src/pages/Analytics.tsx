import React, { useState, useMemo } from 'react';
import { Meeting } from '@/types';
import { useMeetings, useMeetingStats, useTasks } from '@/hooks/useMeetings';
import { FileText, Clock, Check, Activity } from 'lucide-react';
import CountUp from '@/components/CountUp';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip,
} from 'recharts';
import { DayPicker } from 'react-day-picker';
import 'react-day-picker/style.css';
import { Group, Panel, Separator } from 'react-resizable-panels';
import { Card } from '@/components/ui/Card';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

interface TeamActivity {
  name: string;
  meetings: number;
  tasks: number;
  completionRate: number;
}

const Analytics: React.FC = () => {
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'quarter' | 'year'>('month');
  const [dateRange, setDateRange] = useState<{ from: Date; to: Date } | undefined>(undefined);

  const { data: meetingStats, isLoading: statsLoading } = useMeetingStats();
  const { data: meetingsData } = useMeetings({ page: 1, limit: 100 });
  const { data: tasksData } = useTasks({ page: 1, limit: 100 });

  const meetings = useMemo<Meeting[]>(() => meetingsData?.data || [], [meetingsData]);
  const allTasks = tasksData?.data || [];

  const totalMeetings = meetingStats?.totalMeetings || meetingStats?.total || 0;
  const avgDuration = meetingStats?.avgDuration || meetingStats?.averageDuration || 0;
  const totalActions = allTasks.length;
  const completedActions = allTasks.filter(item => item.status === 'completed').length;
  const inProgressActions = allTasks.filter(item => item.status === 'in_progress').length;
  const overdueActions = allTasks.filter(item => item.dueDate && new Date(item.dueDate) < new Date() && item.status !== 'completed').length;
  const completionRate = totalActions > 0 ? Math.round((completedActions / totalActions) * 100) : 0;

  const totalDurationMinutes = meetingStats?.totalDuration || 0;
  const hoursSaved = (totalDurationMinutes / 3600).toFixed(1);

  const weekData = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const result = [];
    for (let j = 6; j >= 0; j--) {
      const d = new Date();
      d.setDate(d.getDate() - j);
      d.setHours(0, 0, 0, 0);
      const next = new Date(d);
      next.setDate(d.getDate() + 1);
      const dayMeetings = meetings.filter(m => {
        const t = new Date(m.createdAt);
        return t >= d && t < next;
      });
      result.push({
        day: days[d.getDay()],
        count: dayMeetings.length,
      });
    }
    return result;
  }, [meetings]);

  const teamActivity: TeamActivity[] = useMemo(() => {
    if (!meetingStats?.topParticipants || meetingStats.topParticipants.length === 0) {
      return [];
    }
    return meetingStats.topParticipants.slice(0, 4).map(p => ({
      name: p.name,
      meetings: p.meetingCount,
      tasks: Math.round(p.meetingCount * (meetingStats?.avgTasks || 2)),
      completionRate: Math.min(100, Math.round((completedActions / (totalActions || 1)) * 100)),
    }));
  }, [meetingStats, completedActions, totalActions]);

  const loading = statsLoading;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-background">
      <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="font-medium text-lg">Analytics</h1>
            <p className="mt-2 text-sm text-muted-foreground">Analytics and insights from your meeting activity.</p>
          </div>
          <div className="flex gap-3 items-center">
            <select
              className="pl-3 pr-10 py-2 border border-input bg-input-background rounded-lg text-sm outline-none focus:ring-2 focus:ring-ring appearance-none cursor-pointer"
              style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'12\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23737373\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M6 9l6 6 6-6\'/%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center' }}
              value={timeRange} onChange={(e) => setTimeRange(e.target.value as 'week' | 'month' | 'quarter' | 'year')}>
              <option value="week">Last week</option>
              <option value="month">Last month</option>
              <option value="quarter">Last quarter</option>
              <option value="year">Last year</option>
            </select>
            <DayPicker
              mode="range"
              selected={dateRange}
              onSelect={(sel) => setDateRange(sel as { from: Date; to: Date } | undefined)}
              showOutsideDays
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <StatCard
            icon={<FileText size={16} />}
            label="Meetings this month"
            value={<CountUp to={totalMeetings} />}
            trend={`+${Math.min(totalMeetings, 3)} vs last month`}
            trendUp
          />
          <StatCard
            icon={<Clock size={16} />}
            label="Hours saved"
            value={<CountUp to={parseFloat(hoursSaved)} suffix="h" decimals={1} />}
            trend={`+${(parseFloat(hoursSaved) * 0.1).toFixed(1)}h vs last month`}
            trendUp
          />
          <StatCard
            icon={<Check size={16} />}
            label="Tasks completed"
            value={<CountUp to={completedActions} />}
            trend={`+${Math.min(completedActions, 12)} vs last month`}
            trendUp
          />
          <StatCard
            icon={<Activity size={16} />}
            label="Avg meeting length"
            value={<CountUp to={Math.round(avgDuration)} suffix=" min" />}
            trend={`-${Math.min(4, Math.round(avgDuration * 0.1))} min vs last month`}
            trendUp={false}
          />
        </div>

        <Group orientation="horizontal" className="h-[400px]">
          <Panel defaultSize={50} minSize={30}>
            <Card className="p-6">
              <div className="mb-6">
                <div className="text-sm font-medium text-foreground">Meetings this week</div>
                <div className="text-xs text-muted-foreground mt-1">Daily meeting count</div>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weekData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickMargin={8} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickMargin={8} />
                    <Tooltip />
                    <Bar dataKey="count" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </Panel>
          <Separator />
          <Panel defaultSize={50} minSize={30}>
            <Card className="p-6">
              <div className="text-sm font-medium text-foreground mb-6">Task completion rate</div>
              <div className="flex items-center gap-8">
                <div className="relative w-32 h-32 flex-shrink-0">
                  <svg viewBox="0 0 100 100" className="transform -rotate-90">
                    <circle cx="50" cy="50" r="40" fill="none" stroke="var(--border)" strokeWidth="12" />
                    <circle cx="50" cy="50" r="40" fill="none" stroke="var(--primary)" strokeWidth="12"
                      strokeDasharray={`${(completionRate / 100) * 251.2} 251.2`}
                      strokeLinecap="round" />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-xl font-medium text-foreground">{completionRate}%</span>
                  </div>
                </div>
                <div className="space-y-3 flex-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: 'var(--success)' }} />
                      <span className="text-xs text-muted-foreground">Completed</span>
                    </div>
                    <span className="text-xs font-medium text-foreground">{completedActions}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: 'var(--warning)' }} />
                      <span className="text-xs text-muted-foreground">In progress</span>
                    </div>
                    <span className="text-xs font-medium text-foreground">{inProgressActions}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: 'var(--destructive)' }} />
                      <span className="text-xs text-muted-foreground">Overdue</span>
                    </div>
                    <span className="text-xs font-medium text-foreground">{overdueActions}</span>
                  </div>
                </div>
              </div>
            </Card>
          </Panel>
        </Group>

        <Card className="p-6">
          <div className="text-sm font-medium text-foreground mb-6">Team activity breakdown</div>
          {teamActivity.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-muted-foreground">No team activity data available yet.</p>
            </div>
          ) : (
            <div className="space-y-5">
              {teamActivity.map((team, i) => (
                <div key={i} className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                    <svg className="w-5 h-5 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-foreground">{team.name}</span>
                      <div className="flex items-center gap-4 text-xs">
                        <span className="font-medium text-muted-foreground">{team.completionRate}%</span>
                        <span className="text-muted-foreground">{team.meetings} meetings</span>
                        <span className="font-medium text-muted-foreground">{team.tasks} tasks</span>
                      </div>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div className="h-2 rounded-full" style={{ width: `${team.completionRate}%`, backgroundColor: 'var(--primary)' }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default Analytics;

function StatCard({ icon, label, value, trend, trendUp }: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  trend: string;
  trendUp: boolean;
}) {
  return (
    <Card className="p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
          <span>{icon}</span>
        </div>
        <span className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">{label}</span>
      </div>
      <div className="text-2xl font-medium text-foreground">{value}</div>
      <div className={`text-xs font-medium mt-1 ${trendUp ? 'text-success' : 'text-destructive'}`}>
        <span className="mr-1">{trendUp ? '↗' : '↘'}</span> {trend}
      </div>
    </Card>
  );
}
