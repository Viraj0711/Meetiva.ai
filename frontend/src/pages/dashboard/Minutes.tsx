import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Search, Clock, Users, ChevronDown, CheckSquare, ScrollText, BookOpen } from 'lucide-react';
import { meetingService } from '@/services';
import { Meeting, MeetingSummary } from '@/types';
import { getAccessToken } from '@/services/api.client';
import { API_BASE_URL } from '@/services/api.config';
import { useAppSelector } from '@/store/hooks';

const GRAD = '#5B3FD6';
const GRAD2 = '#8B5CF6';
const TAG_COLORS = ['#5B3FD6', '#8B5CF6', '#F472B6', '#10B981', '#D97706', '#0EA5E9', '#D946EF', '#EA580C'];

const downloadPDF = async (meetingId: string, title: string) => {
  const token = getAccessToken();
  try {
    const response = await fetch(`${API_BASE_URL}/meetings/${meetingId}/minutes/export`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });
    if (!response.ok) {
      toast.error('Failed to download PDF');
      return;
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/[^a-z0-9-_]+/gi, '_').slice(0, 60) || 'meeting'}_minutes.pdf`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('PDF downloaded');
  } catch (err) {
    console.error('PDF download failed:', err);
    toast.error('Failed to download PDF');
  }
};

const DashboardMinutes: React.FC = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [summaries, setSummaries] = useState<Record<string, MeetingSummary | null>>({});
  const [loading, setLoading] = useState(true);
  const activeTeamId = useAppSelector((state) => state.workspace.activeTeamId);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const result = await meetingService.getMeetings({ limit: 50, teamId: activeTeamId ?? undefined });
        const allMeetings = result.data || [];
        const summaryEntries = await Promise.all(
          allMeetings.slice(0, 10).map(async (m) => {
            const s = await meetingService.getMeetingSummary(m.id).catch(() => null);
            return [m.id, s] as const;
          })
        );
        const summaryMap = Object.fromEntries(summaryEntries);
        setSummaries(summaryMap);
        setMeetings(allMeetings.filter(m => summaryMap[m.id]?.minutesContent));
      } catch (err) {
        console.error('Failed to load meetings:', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [activeTeamId]);

  const handleExpand = (meetingId: string) => {
    setExpandedId(expandedId === meetingId ? null : meetingId);
  };

  const filtered = meetings.filter(m =>
    m.title.toLowerCase().includes(search.toLowerCase()) ||
    (m.participants || []).some(p => p.toLowerCase().includes(search.toLowerCase()))
  );

  const formatDuration = (seconds?: number | null) => {
    if (!seconds) return null;
    const mins = Math.round(seconds / 60);
    if (mins >= 60) return `${Math.floor(mins / 60)}h ${mins % 60}m`;
    return `${mins}m`;
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const chevronClassName = (open: boolean) => open
    ? 'text-muted-foreground flex-shrink-0 transition-transform rotate-180'
    : 'text-muted-foreground flex-shrink-0 transition-transform';

  if (loading) {
    return (
      <div className="py-16 text-center">
        <div className="w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-4" style={{ background: `${GRAD}20` }}>
          <ScrollText size={22} style={{ color: GRAD }} />
        </div>
        <div className="text-base font-bold text-foreground mb-1">Loading minutes...</div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-background">
      <div className="max-w-[860px] mx-auto px-6 py-8">
        <div className="flex items-start justify-between mb-7">
          <div>
            <h1 className="text-xl font-bold text-foreground tracking-tight">Minutes of Meeting</h1>
            <p className="text-sm font-normal text-muted-foreground mt-1">AI-generated meeting minutes, decisions, and summaries.</p>
          </div>
        </div>

        <div className="relative mb-6">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search meetings or participants..."
            className="w-full pl-9 pr-4 py-2.5 rounded-lg text-sm text-foreground outline-none transition-all"
            style={{ background: 'var(--input-background)', border: '1px solid var(--border)' }}
          />
        </div>

        <div className="space-y-3">
          {filtered.map((m, idx) => {
            const open = expandedId === m.id;
            const summary = summaries[m.id];
            const color = TAG_COLORS[idx % TAG_COLORS.length];
            const borderColor = open ? `${color}30` : 'var(--border)';
            return (
              <div key={m.id}
                className="rounded-lg overflow-hidden bg-card transition-all"
                style={{ border: `1px solid ${borderColor}` }}>
                <button className="w-full flex items-center gap-4 px-5 py-4 text-left" onClick={() => handleExpand(m.id)}>
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: color }} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[15px] font-bold text-foreground truncate">{m.title}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white flex-shrink-0" style={{ background: color }}>
                        {m.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-[12px] text-muted-foreground">
                      <span>{formatDate(m.createdAt)}</span>
                      {formatDuration(m.duration) && <><span>·</span><Clock size={11} /><span>{formatDuration(m.duration)}</span></>}
                      {m.participants && m.participants.length > 0 && <><span>·</span><Users size={11} /><span>{m.participants.length} participants</span></>}
                    </div>
                  </div>
                  <ChevronDown size={16} className={chevronClassName(open)} />
                </button>

                {open && (
                  <div className="px-5 pb-5 space-y-4 border-t border-border">
                    {summary ? (
                      <>
                        {summary.minutesContent ? (
                          <div className="pt-4 text-sm text-foreground leading-relaxed">
                            {summary.minutesContent.split('\n').map((line: string, i: number) => {
                              if (line.startsWith('# ')) return <h2 key={i} className="text-lg font-bold mt-4 mb-2 text-foreground">{line.slice(2)}</h2>;
                              if (line.startsWith('## ')) return <h3 key={i} className="text-base font-bold mt-3 mb-1.5 text-foreground">{line.slice(3)}</h3>;
                              if (line.startsWith('### ')) return <h4 key={i} className="text-sm font-semibold mt-2 mb-1 text-foreground">{line.slice(4)}</h4>;
                              if (line.startsWith('- ')) return <li key={i} className="ml-4 list-disc">{line.slice(2)}</li>;
                              if (line.trim() === '') return <div key={i} className="h-1.5" />;
                              return <p key={i} className="mb-1">{line}</p>;
                            })}
                          </div>
                        ) : (
                          <>
                            <div className="pt-4">
                              <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-2">Executive Summary</p>
                              <p className="text-sm text-foreground leading-relaxed">{summary.executiveSummary}</p>
                            </div>

                            {summary.keyPoints && summary.keyPoints.length > 0 && (
                              <div>
                                <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-2">Topics Discussed</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {summary.keyPoints.map((point, i) => {
                                    const tagBg = `${GRAD}10`;
                                    return (
                                      <span key={i} className="px-2.5 py-1 rounded-full text-[11px] font-semibold text-primary" style={{ background: tagBg }}>{point}</span>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {summary.decisions && summary.decisions.length > 0 && (
                              <div>
                                <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-2">Key Decisions</p>
                                <ul className="space-y-1.5">
                                  {summary.decisions.map((d, i) => (
                                    <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                                      <CheckSquare size={14} className="flex-shrink-0 mt-0.5" style={{ color }} />{d}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {m.participants && m.participants.length > 0 && (
                              <div>
                                <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-2">Attendees</p>
                                <div className="flex items-center gap-1.5">
                                    <>
                                      {m.participants.map((p, i) => {
                                        const avatarBg = `linear-gradient(135deg, ${GRAD}, ${GRAD2})`;
                                        const marginLeft = i > 0 ? -8 : 0;
                                        return (
                                          <div key={i} className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white border-2 border-white"
                                            style={{ background: avatarBg, marginLeft }}>
                                            {p.split(' ').map(x => x[0]).join('')}
                                          </div>
                                        )
                                      })}
                                      <span className="text-xs text-muted-foreground ml-2">{m.participants.join(', ')}</span>
                                    </>
                                  </div>
                              </div>
                            )}
                          </>
                        )}

                        <div className="flex items-center justify-between pt-1">
                          <button onClick={() => navigate(`/dashboard/meetings/${m.id}`)}
                            className="text-[11px] font-semibold text-primary hover:underline">
                            View full details →
                          </button>
                          <button onClick={() => downloadPDF(m.id, m.title)}
                            className="px-3 py-1.5 rounded-lg text-[11px] font-semibold text-white transition-all"
                            style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}>
                            <BookOpen size={12} className="inline mr-1" /> Download PDF
                          </button>
                        </div>
                      </>
                    ) : null}
                  </div>
                )}
              </div>
            );
          })}

          {!loading && filtered.length === 0 && (
            <div className="py-16 text-center">
              <div className="w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-4" style={{ background: `${GRAD}20` }}>
                <ScrollText size={22} style={{ color: GRAD }} />
              </div>
              <div className="text-base font-bold text-foreground mb-1">{search ? 'No minutes found' : 'No meetings yet'}</div>
              <p className="text-sm text-muted-foreground">
                {search ? 'Try a different search.' : 'Upload a meeting to generate minutes.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardMinutes;
