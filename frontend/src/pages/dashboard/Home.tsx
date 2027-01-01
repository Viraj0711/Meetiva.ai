import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Check, Clock, Calendar, Upload } from 'lucide-react';
import { Task, Meeting } from '@/types';
import { useSubscription } from '@/hooks/useAuth';
import { useMeetings, useMeetingStats, useTasks } from '@/hooks/useMeetings';

const GRAD = '#5B3FD6';
const GRAD2 = '#8B5CF6';

function buildWeekData(meetings: Meeting[]) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const result = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    const next = new Date(d); next.setDate(d.getDate() + 1);
    const dayMeetings = meetings.filter(m => {
      const t = new Date(m.createdAt);
      return t >= d && t < next;
    });
    result.push({
      day: days[d.getDay()],
      meetings: dayMeetings.length,
      mins: Math.round(dayMeetings.reduce((s, m) => s + (m.duration || 0), 0) / 60),
    });
  }
  return result;
}

type WeekDay = { day: string; meetings: number; mins: number };

function MiniBarChart({ data, metric }: { data: WeekDay[]; metric: 'meetings' | 'mins' }) {
  const [hovered, setHovered] = React.useState<number | null>(null);
  const values = data.map((d) => d[metric]);
  const max = Math.max(...values, 1);

  return (
    <div className="relative w-full" style={{ height: 150 }}>
      <svg width="100%" height="100%" viewBox={`0 0 ${data.length * 48} 150`} preserveAspectRatio="none">
        {[0, 25, 50, 75, 100].map((pct) => (
          <line key={pct} x1={28} x2={data.length * 48}
            y1={10 + (1 - pct / 100) * 110} y2={10 + (1 - pct / 100) * 110}
            stroke="var(--border)" strokeWidth={1}
          />
        ))}
      </svg>
      <div className="absolute inset-0 flex items-end gap-1 px-7 pb-6 pt-2">
        {data.map((d, i) => {
          const val = d[metric];
          const pct = max > 0 ? val / max : 0;
          return (
            <div key={d.day} className="flex-1 flex flex-col items-center justify-end gap-1 cursor-default"
              onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)}
            >
              {hovered === i && (
                <div className="absolute -translate-y-full mb-1 z-10 px-2 py-1 rounded-lg text-[11px] font-semibold text-foreground bg-card border border-border whitespace-nowrap pointer-events-none">
                  {val} {metric}
                </div>
              )}
              <div className="w-full rounded-t-md transition-all duration-150"
                style={{
                  height: `${Math.max(pct * 100, pct > 0 ? 6 : 2)}%`,
                  background: hovered === i ? 'var(--primary)' : `linear-gradient(180deg, ${GRAD2}, ${GRAD})`,
                  opacity: hovered !== null && hovered !== i ? 0.5 : 1,
                  minHeight: val > 0 ? 4 : 2,
                }}
              />
              <span className="text-[10px] text-muted-foreground select-none">{d.day}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Tabs({ tabs, active, onChange }: { tabs: { id: string; label: string }[]; active: string; onChange: (id: string) => void }) {
  return (
    <div className="inline-flex items-center bg-muted rounded-xl p-1 gap-0.5">
      {tabs.map((t) => (
        <button key={t.id} onClick={() => onChange(t.id)}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-150 ${active === t.id ? 'bg-card text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

const DashboardHome: React.FC = () => {
  const navigate = useNavigate();
  const [chartMetric, setChartMetric] = useState<'meetings' | 'mins'>('meetings');
  const { data: subscription } = useSubscription();
  const { data: meetingStats, isLoading: statsLoading } = useMeetingStats();
  const { data: meetingsData } = useMeetings({ page: 1, limit: 50 });
  const { data: tasksData } = useTasks({ page: 1, limit: 100 });

  const loading = statsLoading;
  const meetings = useMemo<Meeting[]>(() => meetingsData?.data || [], [meetingsData]);
  const allTasks: Task[] = tasksData?.data || [];
  const completedActions = allTasks.filter((item: Task) => item.status === 'completed').length;
  const totalTasks = allTasks.length;
  const processingMeetings = meetingStats?.processingMeetings || 0;
  const avgDuration = meetingStats?.avgDuration || meetingStats?.averageDuration || 0;
  const totalMeetings = meetingStats?.totalMeetings || meetingStats?.total || 0;
  const weekData = useMemo(() => buildWeekData(meetings), [meetings]);

  const metricTiles = [
    { l: 'Total meetings',  v: String(totalMeetings), sub: totalMeetings > 0 ? `${totalMeetings} total in workspace` : 'No meetings yet', icon: FileText, accent: GRAD, glow: GRAD },
    { l: 'Completed tasks', v: String(completedActions), sub: totalTasks > 0 ? `${completedActions}/${totalTasks} tasks done` : 'No tasks yet', icon: Check, accent: '#10B981', glow: '#10B981' },
    { l: 'Avg. duration',   v: avgDuration ? `${Math.round(avgDuration)}m` : '0m', sub: totalMeetings > 0 ? `Across ${totalMeetings} meetings` : 'No duration data', icon: Clock, accent: '#F472B6', glow: '#F472B6' },
    { l: 'Processing',      v: String(processingMeetings), sub: processingMeetings > 0 ? 'Meetings in queue' : 'All caught up', icon: Calendar, accent: '#D97706', glow: '#D97706' },
  ];

  return (
    <div className="flex-1 overflow-y-auto bg-background">
      <div className="max-w-5xl mx-auto p-7 space-y-5">
        {/* Hero card */}
        <div className="relative rounded-2xl overflow-hidden bg-card border border-border p-6">
          <div className="h-[3px] w-full mb-4" style={{ background: 'linear-gradient(90deg, #5B3FD6 0%, #8B5CF6 50%, #F472B6 100%)' }} />
          <div className="relative grid grid-cols-1 lg:grid-cols-3">
            <div className="lg:col-span-2 p-0 border-b lg:border-b-0 lg:border-r border-border">
              <div className="text-[10px] font-bold uppercase tracking-[0.12em] mb-4 text-muted-foreground">
                Intelligent command center
              </div>
              <h1 className="text-[26px] font-bold text-foreground leading-tight tracking-[-0.02em] mb-2">
                Your meeting intelligence<br />is alive.
              </h1>
              <p className="text-sm font-normal text-muted-foreground leading-relaxed mb-7 max-w-sm">
                Track summaries, tasks, and calendar sync in a workspace designed to feel edited, not assembled.
              </p>

              <div className="flex items-center gap-8 mb-7 pb-7 border-b border-border">
                {[
                  { l: 'Status',     v: totalMeetings > 0 ? 'Active' : 'Standby',  accent: totalMeetings > 0 ? '#10B981' : '#F472B6' },
                  { l: 'Completion', v: subscription?.isSubscribed ? 'Pro' : 'Free', accent: GRAD },
                  { l: 'Open queue', v: String(processingMeetings), accent: 'var(--foreground)' },
                ].map((s) => (
                  <div key={s.l}>
                    <div className="text-[10px] font-bold uppercase tracking-widest mb-1 text-muted-foreground">{s.l}</div>
                    <div className="text-xl font-bold" style={{ color: s.accent }}>{s.v}</div>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                <button onClick={() => navigate('/dashboard/upload')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs rounded-full font-bold text-white transition-all duration-150 hover:opacity-90 hover:scale-[1.015] active:scale-[0.985] cursor-pointer select-none"
                  style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}>
                  <Upload size={13} /> Upload meeting
                </button>
                <button onClick={() => navigate('/dashboard/meetings')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs rounded-full font-semibold border border-border bg-card transition-all duration-150 hover:border-primary/50 active:scale-[0.985] cursor-pointer select-none"
                  style={{ color: 'var(--primary)' }}>
                  Open meetings
                </button>
              </div>
            </div>

            <div className="flex flex-col divide-y divide-border">
              <div className="p-6 flex-1">
                <div className="flex items-center justify-between mb-4">
                  <div className="text-xs font-bold uppercase tracking-widest text-foreground">Live Summary</div>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold ${totalMeetings > 0 ? 'bg-green-500/10 text-green-400' : 'bg-muted text-muted-foreground'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${totalMeetings > 0 ? 'bg-green-500' : 'bg-muted-foreground'}`} /> {totalMeetings > 0 ? 'Active' : 'Standby'}
                  </span>
                </div>
                <div className="text-sm font-semibold text-foreground mb-3">What the workspace is doing</div>
                <div className="space-y-3">
                  {[
                    { l: 'Meetings', d: totalMeetings > 0 ? `${totalMeetings} meetings in workspace` : 'No meetings yet' },
                    { l: 'Action queue', d: totalTasks > 0 ? `${completedActions}/${totalTasks} tasks completed` : 'No tasks yet' },
                    { l: 'Processing', d: processingMeetings > 0 ? `${processingMeetings} meetings being processed` : 'All meetings processed' },
                  ].map((row) => (
                    <div key={row.l} className="flex gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full flex-shrink-0 mt-1.5 bg-[#F472B6]" />
                      <div>
                        <div className="text-xs font-semibold text-foreground">{row.l}</div>
                        <div className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{row.d}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-6">
                <div className="text-[10px] font-bold uppercase tracking-[0.12em] mb-1 text-muted-foreground">Top Focus</div>
                <div className="text-sm font-bold text-foreground">Current workstream</div>
                <div className="h-1.5 bg-muted rounded-full overflow-hidden mt-3">
                  <div className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(totalTasks > 0 ? Math.round((completedActions / (totalTasks + totalMeetings || 1)) * 100) : 0, 100)}%`, background: `linear-gradient(90deg, ${GRAD}, ${GRAD2})` }} />
                </div>
                <div className="text-[10px] text-muted-foreground mt-1.5">
                  {totalTasks > 0 ? `${completedActions}/${totalTasks} tasks completed` : 'No tasks yet'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4 metric tiles */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {metricTiles.map((s) => (
            <div key={s.l} className="group relative bg-card rounded-xl overflow-hidden border border-border p-5 transition-all duration-200 hover:border-primary/50"
              onMouseEnter={(e) => (e.currentTarget as HTMLElement).style.borderColor = s.accent}
              onMouseLeave={(e) => (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)'}
            >
              <div className="absolute top-0 left-0 right-0 h-[2.5px]" style={{ background: s.accent }} />
              <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-4 transition-transform duration-200 group-hover:scale-105"
                style={{ background: `${s.accent}10`, color: s.accent }}>
                <s.icon size={15} style={{ color: s.accent }} />
              </div>
              <div className="text-2xl font-bold tracking-tight leading-none mb-1" style={{ color: s.accent }}>{loading ? '...' : s.v}</div>
              <div className="text-xs text-muted-foreground mb-1.5">{s.l}</div>
              <div className="text-[10px] font-semibold text-green-400">{s.sub}</div>
            </div>
          ))}
        </div>

        {/* Chart */}
        <div className="bg-card rounded-xl border border-border p-6 relative overflow-hidden">
          <div className="flex items-center justify-between mb-5">
            <div>
              <div className="text-sm font-bold text-foreground">Meeting activity</div>
              <div className="text-xs text-muted-foreground mt-0.5">Last 7 days</div>
            </div>
            <Tabs tabs={[{ id: 'meetings', label: 'Count' }, { id: 'mins', label: 'Duration' }]} active={chartMetric} onChange={(id) => setChartMetric(id as 'meetings' | 'mins')} />
          </div>
          <MiniBarChart data={weekData} metric={chartMetric} />
          {weekData.every(d => d.meetings === 0) && meetings.length === 0 && (
            <div className="text-center py-4">
              <div className="text-xs text-muted-foreground">No meeting data available yet. Upload a meeting to get started.</div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default DashboardHome;
