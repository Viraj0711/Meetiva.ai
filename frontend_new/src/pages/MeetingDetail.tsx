import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { format } from 'date-fns'
import { Share2, Download } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs'
import { Avatar } from '@/components/ui/Avatar'
import { EmptyState } from '@/components/ui/EmptyState'
import { Dialog } from '@/components/ui/Dialog'
import { toast } from 'sonner'
import { cn } from '@/lib/cn'
import {
  fetchMeeting,
  fetchTranscript,
  fetchSummary,
  fetchTasksForMeeting,
  completeTask,
  deleteMeeting,
  Meeting,
  Transcript,
  MeetingSummary,
  Task,
  TaskStatus,
} from '@/lib/mockData'

type SentimentType = 'positive' | 'neutral' | 'negative'

const STATUS_LABEL: Record<Meeting['status'], string> = {
  pending: 'Pending', uploading: 'Uploading', processing: 'Processing',
  transcribing: 'Transcribing', analyzing: 'Analyzing', completed: 'Completed', failed: 'Failed',
}
const STATUS_VARIANT: Record<Meeting['status'], 'default' | 'secondary' | 'destructive'> = {
  pending: 'default', uploading: 'secondary', processing: 'secondary',
  transcribing: 'secondary', analyzing: 'secondary', completed: 'default', failed: 'destructive',
}
const formatTime = (seconds: number) => {
  const minutes = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${minutes}:${secs.toString().padStart(2, '0')}`
}

const sentimentVariant = (sentiment: SentimentType): 'default' | 'secondary' | 'destructive' => {
  if (sentiment === 'positive') return 'default'
  if (sentiment === 'negative') return 'destructive'
  return 'secondary'
}

export default function MeetingDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [meeting, setMeeting] = useState<Meeting | null>(null)
  const [transcript, setTranscript] = useState<Transcript | null>(null)
  const [summary, setSummary] = useState<MeetingSummary | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [raw, setRaw] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [m, tr, s, t] = await Promise.all([
        fetchMeeting(id!),
        fetchTranscript(id!),
        fetchSummary(id!),
        fetchTasksForMeeting(id!),
      ])
      setMeeting(m)
      setTranscript(tr)
      setSummary(s)
      setTasks(t)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load meeting')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => { load() }, [id, load])

  const handleDelete = async () => {
    const ok = await deleteMeeting(id!)
    if (ok) {
      toast('Meeting deleted')
      setDeleteOpen(false)
      navigate('/dashboard')
    } else {
      toast('Could not delete meeting')
    }
  }

  const markComplete = (taskId: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, status: 'completed' as TaskStatus, completedAt: new Date().toISOString() }
          : t,
      ),
    )
    completeTask(taskId)
  }

  if (loading) {
    return (
      <div className="container py-[80px] flex flex-col items-center gap-[16px] text-[var(--color-ink-2)]">
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" stroke="currentColor" strokeWidth="4" />
        </svg>
        <p className="text-sm">Loading meeting…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container py-[80px]">
        <EmptyState
          title="Could not load meeting"
          description={error}
          action={<Button onClick={load}>Try again</Button>}
        />
      </div>
    )
  }

  if (!meeting) {
    return (
      <div className="container py-[80px]">
        <EmptyState
          title="Meeting not found"
          description={`No meeting with id "${id}" exists.`}
          action={<Button onClick={() => navigate('/dashboard')}>Back to dashboard</Button>}
        />
      </div>
    )
  }

  const duration = meeting.duration != null ? `${meeting.duration} min` : '—'
  const meetingTasks = tasks.filter((t) => t.meetingId === meeting.id)

  return (
    <div className="container py-[40px] lg:py-[80px]">
      {/* ── Header ── */}
      <header className="mb-[40px]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-[20px]">
          <div className="flex flex-col gap-[8px]">
            <p className="text-[var(--color-ink-2)] text-xs font-medium tracking-[0.1em]">Meeting</p>
            <h1 className="font-display font-light tracking-display text-ink text-[clamp(1.5rem,2vw+1rem,2.25rem)]">
              {meeting.title}
            </h1>
            {meeting.description && (
              <p className="text-[var(--color-ink-2)] text-sm mt-[8px]">{meeting.description}</p>
            )}
          </div>
          <div className="flex flex-col sm:flex-row gap-[12px] items-end sm:items-center w-full sm:w-auto">
            <div className="flex flex-col gap-[2px]">
              <span className="text-[var(--color-muted)] text-xs font-medium">Date</span>
              <span className="text-ink text-sm num">
                {format(new Date(meeting.createdAt), 'MMM d, yyyy')}
              </span>
            </div>
            <div className="flex flex-col gap-[2px]">
              <span className="text-[var(--color-muted)] text-xs font-medium">Duration</span>
              <span className="text-ink text-sm num">{duration}</span>
            </div>
            <Badge variant={STATUS_VARIANT[meeting.status]}>{STATUS_LABEL[meeting.status]}</Badge>
          </div>
        </div>
        <div className="mt-[32px] flex flex-col sm:flex-row gap-[12px]">
          <Button variant="outline" onClick={() => toast('Share link copied')}>
            <Share2 size={16} className="mr-[6px]" />Share
          </Button>
          <Button variant="outline" onClick={() => toast('Exporting minutes…')}>
            <Download size={16} className="mr-[6px]" />Export
          </Button>
          <Button variant="ghost" onClick={() => setDeleteOpen(true)}>
            Delete
          </Button>
        </div>
      </header>

      {/* ── Tabs ── */}
      <Tabs defaultValue="transcript">
        <TabsList>
          <TabsTrigger value="transcript">Transcript</TabsTrigger>
          <TabsTrigger value="summary">Summary</TabsTrigger>
          <TabsTrigger value="minutes">Minutes</TabsTrigger>
        </TabsList>

        {/* ── Transcript ── */}
        <TabsContent value="transcript" className="pt-[24px]">
          <div className="flex gap-[12px] mb-[24px]">
            <Button variant="ghost" size="sm" className={cn(!raw && 'text-[var(--color-ink)]')} onClick={() => setRaw(false)}>
              Formatted
            </Button>
            <Button variant="ghost" size="sm" className={cn(raw && 'text-[var(--color-ink)]')} onClick={() => setRaw(true)}>
              Raw
            </Button>
          </div>
          <div className="card h-[520px] overflow-y-auto p-[24px]">
            {raw ? (
              <p className="text-[var(--color-ink-2)] leading-relaxed whitespace-pre-wrap">
                {transcript?.fullText ?? ''}
              </p>
            ) : transcript?.segments.length ? (
              <div className="space-y-[16px]">
                {transcript.segments.map((seg) => (
                  <div key={seg.id ?? seg.startTime} className="space-y-[8px]">
                    <div className="flex items-baseline gap-[10px]">
                      <span className="text-[var(--color-ink-2)] text-xs font-medium">
                        {seg.speaker}
                      </span>
                      <span className="text-[var(--color-muted)] text-xs num">
                        {formatTime(seg.startTime)}
                      </span>
                      <span className="text-[var(--color-muted)] text-xs num">
                        — {formatTime(seg.endTime)}
                      </span>
                    </div>
                    <p className="text-[var(--color-ink-2)] text-sm leading-relaxed">{seg.text}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[var(--color-ink-2)] text-sm">No transcript available.</p>
            )}
          </div>
        </TabsContent>

        {/* ── Summary ── */}
        <TabsContent value="summary" className="pt-[24px]">
          <div className="space-y-[32px]">
            <Card className="p-[24px]">
              <h3 className="text-ink font-medium mb-[16px] text-lg">Summary</h3>
              <p className="text-[var(--color-ink-2)] leading-relaxed">
                {summary?.fullSummary ?? summary?.executiveSummary ?? 'No summary available.'}
              </p>
            </Card>
            <div className="grid gap-[24px] sm:grid-cols-3">
              <section>
                <h3 className="text-ink font-medium mb-[12px] text-md">Key points</h3>
                <ul className="space-y-[8px] text-[var(--color-ink-2)] text-sm list-disc pl-[20px]">
                  {(summary?.keyPoints ?? []).map((point, i) => (
                    <li key={i}>{point}</li>
                  ))}
                </ul>
              </section>
              <section>
                <h3 className="text-ink font-medium mb-[12px] text-md">Decisions</h3>
                <ul className="space-y-[8px] text-[var(--color-ink-2)] text-sm list-disc pl-[20px]">
                  {(summary?.decisions ?? []).map((decision, i) => (
                    <li key={i}>{decision}</li>
                  ))}
                </ul>
              </section>
              <section>
                <h3 className="text-ink font-medium mb-[12px] text-md">Open questions</h3>
                <ul className="space-y-[8px] text-[var(--color-ink-2)] text-sm list-disc pl-[20px]">
                  {(summary?.openQuestions ?? []).map((question, i) => (
                    <li key={i}>{question}</li>
                  ))}
                </ul>
              </section>
            </div>
            <Card className="p-[24px]">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-[12px] mb-[20px]">
                <div className="flex items-center gap-[10px]">
                  <span className="text-[var(--color-muted)] text-xs font-medium">Sentiment</span>
                  <Badge variant={sentimentVariant(summary?.sentiment ?? 'neutral')}>
                    {summary?.sentiment ?? '—'}
                  </Badge>
                </div>
                <span className="text-[var(--color-muted)] text-xs num">{meetingTasks.length} action items</span>
              </div>
              {meetingTasks.length === 0 ? (
                <p className="text-[var(--color-ink-2)] text-sm">No action items.</p>
              ) : (
                <div>
                  {meetingTasks.map((t) => (
                    <div key={t.id} className="flex items-center gap-[14px] p-[14px] border-b border-rule last:border-0">
                      <input
                        type="checkbox"
                        checked={t.status === 'completed'}
                        onChange={() => markComplete(t.id)}
                        aria-label={`Mark "${t.title}" complete`}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-ink text-sm font-medium truncate">{t.title}</div>
                        <div className="flex items-center gap-[10px] text-[var(--color-ink-2)] text-xs mt-[2px]">
                          <Avatar name={t.assignee ?? '?'} size="sm" />
                          {t.assignee && <span className="truncate">{t.assignee}</span>}
                          {t.dueDate && <span className="num">· {format(new Date(t.dueDate), 'MMM d')}</span>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </TabsContent>

        {/* ── Minutes ── */}
        <TabsContent value="minutes" className="pt-[24px]">
          <div className="card p-[24px]">
            {summary?.minutesContent ? (
              <div className="whitespace-pre-wrap text-[var(--color-ink-2)] text-sm leading-relaxed">
                {summary.minutesContent}
              </div>
            ) : (
              <p className="text-[var(--color-ink-2)] text-sm">No minutes recorded for this meeting.</p>
            )}
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <div className="p-[24px]">
          <h3 className="text-ink font-medium mb-[8px]">Delete meeting?</h3>
          <p className="text-[var(--color-ink-2)] text-sm mb-[24px]">
            This cannot be undone.
          </p>
          <div className="flex justify-end gap-[12px]">
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleDelete}>Delete</Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
}
