import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Check, Clock, Calendar, Upload } from 'lucide-react';
import { Task, Meeting } from '@/types';
import { useMeetings, useMeetingStats, useTasks } from '@/hooks/useMeetings';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

const buildWeekData = (meetings: Meeting[]) => {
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
};

type WeekDay = { day: string; meetings: number; mins: number };

function MiniBarChart({ data, metric }: { data: WeekDay[]; metric: 'meetings' | 'mins' }) {
  const [hovered, setHovered] = React.useState<number | null>(null);
  const values = data.map((d) => d[metric]);
  const max = Math.max(...values, 1);

  return (
    <div className="relative w-full" style={{ height: 140 }}>
      <svg width="100%" height="100%" viewBox={`0 0 ${data.length * 48} 140`} preserveAspectRatio="none">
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
                <div className="absolute -translate-y-full mb-1 z-10 px-2 py-1 rounded-md text-[11px] font-medium text-foreground bg-card border border-border whitespace-nowrap pointer-events-none">
                  {val} {metric}
                </div>
              )}
              <div className="w-full rounded-t transition-colors"
                style={{
                  height: `${Math.max(pct * 100, pct > 0 ? 6 : 2)}%`,
                  background: hovered === i ? 'var(--primary)' : 'var(--muted-foreground)',
                  opacity: hovered !== null && hovered !== i ? 0.4 : 1,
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
    <div className="inline-flex items-center bg-muted rounded-lg p-0.5 gap-0.5">
      {tabs.map((t) => (
        <button key={t.id} onClick={() => onChange(t.id)}
          className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${active === t.id ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

const DashboardHome: React.FC = () => {
  const navigate = useNavigate();
  const [chartMetric, setChartMetric] = useState<'meetings' | 'mins'>('meetings');
  const { data: meetingStats } = useMeetingStats();
  const { data: meetingsData } = useMeetings({ page: 1, limit: 50 });
  const { data: tasksData } = useTasks({ page: 1, limit: 100 });
  const meetings = useMemo<Meeting[]>(() => meetingsData?.data || [], [meetingsData]);
  const allTasks: Task[] = tasksData?.data || [];
  const completedActions = allTasks.filter((item: Task) => item.status === 'completed').length;
  const totalTasks = allTasks.length;
  const processingMeetings = meetingStats?.processingMeetings || 0;
  const avgDuration = meetingStats?.avgDuration || meetingStats?.averageDuration || 0;
  const totalMeetings = meetingStats?.totalMeetings || meetingStats?.total || 0;
  const weekData = useMemo(() => buildWeekData(meetings), [meetings]);

  return (
    <div className="flex-1 overflow-y-auto bg-background">
      <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-medium text-2xl mb-1">Dashboard</h1>
            <p className="text-sm text-muted-foreground">Your meeting activity at a glance.</p>
          </div>
          <Button size="sm" onClick={() => navigate('/dashboard/upload')}>
            <Upload size={14} /> Upload
          </Button>
        </div>

        {/* Key metrics - one line, reading size */}
        <div className="flex flex-wrap items-center gap-8 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <FileText size={14} className="text-muted-foreground" />
            <span className="text-foreground font-medium">{totalMeetings}</span> meetings
          </div>
          <div className="flex items-center gap-2">
            <Check size={14} className="text-muted-foreground" />
            <span className="text-foreground font-medium">{completedActions}</span> of {totalTasks} tasks done
          </div>
          <div className="flex items-center gap-2">
            <Clock size={14} className="text-muted-foreground" />
            <span className="text-foreground font-medium">{Math.round(avgDuration)}m</span> avg
          </div>
          <div className="flex items-center gap-2">
            <Calendar size={14} className="text-muted-foreground" />
            <span className="text-foreground font-medium">{processingMeetings}</span> processing
          </div>
        </div>

        {/* Chart */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-medium text-foreground">This week</h2>
            <Tabs
              tabs={[
                { id: 'meetings', label: 'Meetings' },
                { id: 'mins', label: 'Minutes' },
              ]}
              active={chartMetric}
              onChange={(id) => setChartMetric(id as 'meetings' | 'mins')}
            />
          </div>
          <MiniBarChart data={weekData} metric={chartMetric} />
        </Card>

        {/* Recent meetings */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-medium text-foreground">Recent meetings</h2>
            <button onClick={() => navigate('/dashboard/meetings')} className="text-xs text-muted-foreground hover:text-foreground transition-colors">
              View all
            </button>
          </div>
          {meetings.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-muted-foreground">No meetings yet.</p>
              <Button variant="ghost" size="sm" className="mt-3" onClick={() => navigate('/dashboard/upload')}>
                Upload your first meeting
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {meetings.slice(0, 5).map((m) => (
                <button
                  key={m.id}
                  onClick={() => navigate(`/dashboard/meetings/${m.id}`)}
                  className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors text-left">
                  <div>
                    <div className="text-sm font-medium text-foreground">{m.title || 'Untitled meeting'}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {new Date(m.createdAt).toLocaleDateString()} · {Math.round((m.duration || 0) / 60)}m
                    </div>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    m.status === 'completed' ? 'bg-success text-success-foreground' :
                    m.status === 'processing' ? 'bg-warning text-warning-foreground' :
                    'bg-muted text-muted-foreground'
                  }`}>
                    {m.status}
                  </span>
                </button>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default DashboardHome;
