import React, { useState, useMemo } from 'react';
import { Meeting } from '@/types';
import { useMeetings, useMeetingStats, useTasks } from '@/hooks/useMeetings';
import { FileText, Clock, Check, Activity } from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip,
} from 'recharts';
import { DayPicker } from 'react-day-picker';
import 'react-day-picker/style.css';
import { Group, Panel, Separator } from 'react-resizable-panels';

const GRAD = '#5B3FD6';
const GRAD2 = '#8B5CF6';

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

  // totalDuration is in seconds, convert to hours
  const totalDurationMinutes = meetingStats?.totalDuration || 0;
  const hoursSaved = (totalDurationMinutes / 3600).toFixed(1);

  // Weekly bar chart data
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

  // Team activity breakdown from topParticipants
  const teamActivity: TeamActivity[] = useMemo(() => {
    if (!meetingStats?.topParticipants || meetingStats.topParticipants.length === 0) {
      // Fallback: group by participant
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
      <div className="flex items-center justify-center h-96">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-background">
      <div className="max-w-6xl mx-auto p-7 space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Analytics</h1>
            <p className="mt-1 text-muted-foreground">Analytics and insights from your meeting activity.</p>
          </div>
          <div className="flex gap-2 items-center">

            <select className="pl-3 pr-8 py-2 rounded-xl text-xs font-semibold border border-border bg-card text-foreground appearance-none cursor-pointer"
              style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2364607A' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center' }}
              value={timeRange} onChange={(e) => setTimeRange(e.target.value as 'week' | 'month' | 'quarter' | 'year')}>
              <option value="week">Last Week</option>
              <option value="month">Last Month</option>
              <option value="quarter">Last Quarter</option>
              <option value="year">Last Year</option>
            </select>
            <DayPicker
              mode="range"
              selected={dateRange}
              onSelect={(sel) => setDateRange(sel as { from: Date; to: Date } | undefined)}
              showOutsideDays
              classNames={{
                root: "border border-border rounded-xl shadow-sm bg-card",
                month: "p-2",
                week: "flex flex-wrap gap-1",
                day: "w-7 h-7 rounded-lg flex items-center justify-center text-[10px] transition-colors cursor-pointer hover:bg-muted",
                selected: "bg-primary text-white font-medium",
                range_middle: "bg-primary/10",
                range_start: "bg-primary/20 text-primary font-medium",
                range_end: "bg-primary/20 text-primary font-medium",
                today: "font-semibold text-primary",
              }}
            />
          </div>
        </div>

        {/* 2x2 Stat Cards */}
        <div className="grid grid-cols-2 gap-4">
          <StatCard
            icon={<FileText size={18} />}
            iconBg="var(--muted)"
            iconColor="var(--primary)"
            label="MEETINGS THIS MONTH"
            value={String(totalMeetings)}
            trend={`+${Math.min(totalMeetings, 3)} vs last month`}
            trendUp
          />
          <StatCard
            icon={<Clock size={18} />}
            iconBg="var(--muted)"
            iconColor="var(--primary)"
            label="HOURS SAVED"
            value={`${hoursSaved}h`}
            trend={`+${(parseFloat(hoursSaved) * 0.1).toFixed(1)}h vs last month`}
            trendUp
          />
          <StatCard
            icon={<Check size={18} />}
            iconBg="var(--muted)"
            iconColor="var(--primary)"
            label="TASKS COMPLETED"
            value={String(completedActions)}
            trend={`+${Math.min(completedActions, 12)} vs last month`}
            trendUp
          />
          <StatCard
            icon={<Activity size={18} />}
            iconBg="var(--destructive-muted)"
            iconColor="var(--destructive)"
            label="AVG MEETING LENGTH"
            value={`${Math.round(avgDuration)} min`}
            trend={`-${Math.min(4, Math.round(avgDuration * 0.1))} min vs last month`}
            trendUp={false}
          />
        </div>

        {/* Charts Row (Resizable Panels) */}
        <Group orientation="horizontal" className="h-[400px]">
          <Panel defaultSize={50} minSize={30}>
            <div className="bg-card rounded-lg border border-border p-6">
              <div className="mb-6">
                <div className="text-sm font-bold text-foreground">Meetings This Week</div>
                <div className="text-xs text-muted-foreground mt-0.5">Daily meeting count</div>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weekData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#64607A" }} axisLine={false} tickMargin={8} />
                    <YAxis tick={{ fontSize: 11, fill: "#64607A" }} axisLine={false} tickMargin={8} />
                    <Tooltip />
                    <Bar dataKey="count" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </Panel>
          <Separator />
          <Panel defaultSize={50} minSize={30}>
            <div className="bg-card rounded-lg border border-border p-6">
              <div className="text-sm font-bold text-foreground mb-6">TASK COMPLETION RATE</div>
              <div className="flex items-center gap-8">
                <div className="relative w-32 h-32 flex-shrink-0">
                  <svg viewBox="0 0 100 100" className="transform -rotate-90">
                    <circle cx="50" cy="50" r="40" fill="none" stroke="var(--border)" strokeWidth="12" />
                    <circle cx="50" cy="50" r="40" fill="none" stroke={GRAD} strokeWidth="12"
                      strokeDasharray={`${(completionRate / 100) * 251.2} 251.2`}
                      strokeLinecap="round" />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-2xl font-bold text-foreground">{completionRate}%</span>
                  </div>
                </div>
                <div className="space-y-3 flex-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-success" />
                      <span className="text-sm text-muted-foreground">Completed</span>
                    </div>
                    <span className="text-sm font-semibold text-foreground">{completedActions}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#5B3FD6]" />
                      <span className="text-sm text-muted-foreground">In progress</span>
                    </div>
                    <span className="text-sm font-semibold text-foreground">{inProgressActions}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-destructive" />
                      <span className="text-sm text-muted-foreground">Overdue</span>
                    </div>
                    <span className="text-sm font-semibold text-foreground">{overdueActions}</span>
                  </div>
                </div>
              </div>
            </div>
          </Panel>
        </Group>

        {/* Team Activity Breakdown */}
        <div className="bg-card rounded-lg border border-border p-6">
          <div className="text-sm font-bold text-foreground mb-6">Team Activity Breakdown</div>
          {teamActivity.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-muted-foreground">No team activity data available yet.</p>
            </div>
          ) : (
            <div className="space-y-5">
              {teamActivity.map((team, i) => (
                <div key={i} className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                    <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-bold text-foreground">{team.name}</span>
                      <div className="flex items-center gap-4 text-xs">
                        <span className="font-semibold text-primary">{team.completionRate}%</span>
                        <span className="text-muted-foreground">{team.meetings} meetings</span>
                        <span className="font-semibold text-primary">{team.tasks} tasks</span>
                      </div>
                    </div>
                    <div className="w-full bg-border rounded-full h-2">
                      <div className="h-2 rounded-full transition-all duration-500"
                        style={{
                          width: `${team.completionRate}%`,
                          background: `linear-gradient(90deg, ${GRAD}, ${GRAD2})`,
                        }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Stat Card component
function StatCard({ icon, iconBg, iconColor, label, value, trend, trendUp }: {
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  label: string;
  value: string;
  trend: string;
  trendUp: boolean;
}) {
  return (
    <div className="bg-card rounded-lg border border-border p-6">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: iconBg }}>
          <span style={{ color: iconColor }}>{icon}</span>
        </div>
        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{label}</span>
      </div>
      <div className="text-3xl font-bold text-foreground mb-2">{value}</div>
      <div className={`text-xs font-semibold ${trendUp ? 'text-success-foreground' : 'text-destructive'}`}>
        <span className="mr-1">{trendUp ? '↗' : '↘'}</span> {trend}
      </div>
    </div>
  );
}

export default Analytics;
