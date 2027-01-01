import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Clock, Users, ChevronDown, CheckSquare, BookOpen } from 'lucide-react';
import { meetingService } from '@/services';
import { Meeting, MeetingSummary } from '@/types';
import { API_BASE_URL } from '@/services/api.config';
import { useAppSelector } from '@/store/hooks';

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

  return (
    <div className="flex-1 overflow-y-auto bg-background">
      <div className="max-w-[860px] mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="font-medium text-lg">Minutes of meeting</h1>
            <p className="mt-2 text-sm text-muted-foreground">AI-generated meeting minutes, decisions, and summaries.</p>
          </div>
        </div>

        <div className="relative mb-8">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search meetings or participants…"
            className="w-full pl-9 pr-4 py-2.5 rounded-lg text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
            style={{ backgroundColor: 'var(--input-background)', borderColor: 'var(--border)' }}
          />
        </div>

        <div className="space-y-3">
          {loading ? (
            <div className="py-16 text-center">
              <div className="w-8 h-8 border-2 border-border border-t-primary rounded-full animate-spin mx-auto mb-4" />
              <div className="text-base font-medium text-foreground mb-1">Loading minutes…</div>
            </div>
          ) : filtered.map((m) => {
            const open = expandedId === m.id;
            const summary = summaries[m.id];
            return (
              <div key={m.id} className="rounded-lg overflow-hidden border border-border bg-card">
                <button className="w-full flex items-center gap-4 px-5 py-4 text-left" onClick={() => handleExpand(m.id)}>
                  <div className="w-2 h-2 rounded-full flex-shrink-0 bg-muted-foreground" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm text-foreground truncate">{m.title}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                        m.status === 'completed' ? 'bg-success/10 text-success' :
                        m.status === 'processing' ? 'bg-warning/10 text-warning' :
                        'bg-muted text-muted-foreground'
                      }`}>
                        {m.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-[12px] text-muted-foreground">
                      <span>{formatDate(m.createdAt)}</span>
                      {formatDuration(m.duration) && <><span>·</span><Clock size={11} /><span>{formatDuration(m.duration)}</span></>}
                      {m.participants && m.participants.length > 0 && <><span>·</span><Users size={11} /><span>{m.participants.length} participants</span></>}
                    </div>
                  </div>
                  <ChevronDown size={16} className={`text-muted-foreground flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
                </button>

                {open && (
                  <div className="px-5 pb-5 space-y-4 border-t border-border">
                    {summary ? (
                      <>
                        {summary.minutesContent ? (
                          <div className="pt-4 text-sm text-foreground leading-relaxed">
                            {summary.minutesContent.split('\n').map((line: string, i: number) => {
                              if (line.startsWith('# ')) return <h2 key={i} className="font-medium text-base mt-4 mb-2">{line.slice(2)}</h2>;
                              if (line.startsWith('## ')) return <h3 key={i} className="font-medium text-sm mt-3 mb-1.5">{line.slice(3)}</h3>;
                              if (line.startsWith('### ')) return <h4 key={i} className="font-medium text-xs mt-2 mb-1">{line.slice(4)}</h4>;
                              if (line.startsWith('- ')) return <li key={i} className="ml-4 list-disc text-sm text-foreground">{line.slice(2)}</li>;
                              if (line.trim() === '') return <div key={i} className="h-1.5" />;
                              return <p key={i} className="mb-1 text-sm text-foreground">{line}</p>;
                            })}
                          </div>
                        ) : (
                          <>
                            <div className="pt-4">
                              <p className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground mb-2">Executive summary</p>
                              <p className="text-sm text-foreground leading-relaxed">{summary.executiveSummary}</p>
                            </div>

                            {summary.keyPoints && summary.keyPoints.length > 0 && (
                              <div>
                                <p className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground mb-2">Topics discussed</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {summary.keyPoints.map((point, i) => (
                                    <span key={i} className="px-2.5 py-1 rounded text-[11px] font-medium border border-border bg-muted/50 text-muted-foreground">{point}</span>
                                  ))}
                                </div>
                              </div>
                            )}

                            {summary.decisions && summary.decisions.length > 0 && (
                              <div>
                                <p className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground mb-2">Key decisions</p>
                                <ul className="space-y-1.5">
                                  {summary.decisions.map((d, i) => (
                                    <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                                      <CheckSquare size={14} className="flex-shrink-0 mt-0.5 text-muted-foreground" />{d}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {m.participants && m.participants.length > 0 && (
                              <div>
                                <p className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground mb-2">Attendees</p>
                                <div className="flex items-center gap-1.5">
                                  {m.participants.map((p, i) => (
                                    <div key={i} className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-medium text-muted-foreground bg-muted border border-border">
                                      {p.split(' ').map(x => x[0]).join('')}
                                    </div>
                                  ))}
                                  <span className="text-xs text-muted-foreground ml-2">{m.participants.join(', ')}</span>
                                </div>
                              </div>
                            )}
                          </>
                        )}
                      </>
                    ) : null}

                    <div className="flex items-center justify-between pt-1">
                      <button onClick={() => navigate(`/dashboard/meetings/${m.id}`)}
                        className="text-[11px] font-medium text-muted-foreground hover:text-foreground">
                        View full details →
                      </button>
                      <a
                        href={`${API_BASE_URL}/meetings/${m.id}/minutes/export`}
                        download={`${m.title.replace(/[^a-z0-9-_]+/gi, '_').slice(0, 60) || 'meeting'}_minutes.pdf`}
                        className="text-[11px] font-medium text-muted-foreground hover:text-foreground flex items-center gap-1"
                      >
                        <BookOpen size={12} className="mr-1" /> Download PDF
                      </a>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {!loading && filtered.length === 0 && (
            <div className="py-16 text-center">
              <p className="text-sm text-muted-foreground">{search ? 'No minutes found.' : 'No meetings yet.'}</p>
              <p className="text-sm text-muted-foreground mt-2">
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
