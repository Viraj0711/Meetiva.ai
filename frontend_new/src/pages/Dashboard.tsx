import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { format, isWithinInterval, subDays } from 'date-fns'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/Tabs'
import { Avatar } from '@/components/ui/Avatar'
import { EmptyState } from '@/components/ui/EmptyState'
import { toast } from 'sonner'
import { fetchMeetings, fetchTasks, Meeting, Task, MeetingStatus } from '@/lib/mockData'

type MeetingTab = 'all' | 'completed' | 'processing'

const STATUS_LABEL: Record<MeetingStatus, string> = {
  pending: 'Pending', uploading: 'Uploading', processing: 'Processing',
  transcribing: 'Transcribing', analyzing: 'Analyzing', completed: 'Completed', failed: 'Failed',
}
const STATUS_VARIANT: Record<MeetingStatus, 'default' | 'secondary' | 'destructive'> = {
  pending: 'default', uploading: 'secondary', processing: 'secondary',
  transcribing: 'secondary', analyzing: 'secondary', completed: 'default', failed: 'destructive',
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [meetings, setMeetings] = useState<Meeting[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<MeetingTab>('all')

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [m, t] = await Promise.all([fetchMeetings(), fetchTasks()])
      setMeetings(m)
      setTasks(t)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const now = new Date()
  // Real number derived from the loaded meetings, not an invented metric.
  const meetingsThisWeek = meetings.filter((m) =>
    isWithinInterval(new Date(m.createdAt), { start: subDays(now, 7), end: now }),
  ).length
  const visibleMeetings = meetings.filter((m) => tab === 'all' || m.status === tab)
  const formatDate = (iso: string) => format(new Date(iso), 'MMM d, yyyy')

  const upcoming = [...tasks]
    .filter((t) => t.status !== 'completed' && t.status !== 'cancelled' && t.dueDate)
    .sort((a, b) => (a.dueDate || '') < (b.dueDate || '') ? -1 : (a.dueDate || '') > (b.dueDate || '') ? 1 : 0)
    .slice(0, 3)

  if (loading) {
    return (
      <div className="container py-[80px] flex flex-col items-center gap-[16px] text-[var(--color-ink-2)]">
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" stroke="currentColor" strokeWidth="4" />
        </svg>
        <p className="text-sm">Loading meetings…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container py-[80px]">
        <EmptyState
          title="Could not load meetings"
          description={error}
          action={<Button onClick={load}>Try again</Button>}
        />
      </div>
    )
  }

  return (
    <div className="container py-[40px] lg:py-[80px]">
      {/* ── Hero band ── */}
      <section className="border-b border-rule-2 pb-[40px] mb-[56px] lg:mb-[96px]">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-[24px] lg:gap-[64px]">
          <div className="flex flex-col gap-[8px]">
            <p className="text-[var(--color-ink-2)] text-sm font-medium">Welcome back</p>
            <h2 className="font-display font-light tracking-display text-ink text-[var(--text-2xl)]">
              {format(now, 'EEEE, MMMM d, yyyy')}
            </h2>
          </div>
          <div className="flex items-end gap-[32px] lg:gap-[48px]">
            <div className="text-right">
              <p className="text-[var(--color-muted)] text-xs font-medium">Meetings this week</p>
              <p className="num font-display font-light text-ink text-[var(--text-2xl)]">{meetingsThisWeek}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Quick actions ── */}
      <div className="flex flex-col sm:flex-row gap-[16px] mb-[56px] lg:mb-[80px]">
        <Button onClick={() => navigate('/meetings')}>New Meeting</Button>
        <Button variant="outline" onClick={() => toast('Upload audio to create a new meeting')}>
          Upload Audio
        </Button>
        <Button variant="ghost" onClick={() => toast('Sharing is coming soon')}>Share</Button>
      </div>

      {/* ── Recent meetings + upcoming tasks ── */}
      <div className="grid gap-[32px] lg:grid-cols-[1fr_320px]">
        <section>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-[20px] mb-[24px]">
            <h2 className="font-display font-light tracking-display text-ink text-xl">Recent meetings</h2>
            <Tabs defaultValue="all" onValueChange={(value) => setTab(value as MeetingTab)}>
              <TabsList>
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="completed">Completed</TabsTrigger>
                <TabsTrigger value="processing">Processing</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {visibleMeetings.length === 0 ? (
            <EmptyState
              title={tab === 'all' ? 'No meetings yet' : `No ${tab} meetings`}
              description={tab === 'all'
                ? 'Record a meeting to see it here.'
                : `There are no ${tab} meetings right now.`}
              action={<Button onClick={() => navigate('/meetings')}>New meeting</Button>}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full tbody border-collapse">
                <thead>
                  <tr className="text-[var(--color-muted)] text-xs">
                    <th className="w-[32%]">Title</th>
                    <th className="w-[17%]">Date</th>
                    <th className="w-[13%] num">Duration</th>
                    <th className="w-[16%]">Status</th>
                    <th>Preview</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleMeetings.map((m) => (
                    <tr key={m.id} className="cursor-pointer">
                      <td className="px-4">
                        <Link to={`/meetings/${m.id}`} className="text-ink font-medium">
                          {m.title}
                        </Link>
                      </td>
                      <td className="px-4 num text-[var(--color-ink-2)] text-sm">{formatDate(m.createdAt)}</td>
                      <td className="px-4 num text-[var(--color-ink-2)] text-sm">
                        {m.duration != null ? `${m.duration} min` : '—'}
                      </td>
                      <td className="px-4">
                        <Badge variant={STATUS_VARIANT[m.status]}>{STATUS_LABEL[m.status]}</Badge>
                      </td>
                      <td className="px-4 text-[var(--color-ink-2)] text-sm">
                        {m.description ?? 'No preview available.'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside>
          <h2 className="font-display font-light tracking-display text-ink text-xl mb-[24px]">
            Upcoming tasks
          </h2>
          <div className="space-y-[16px]">
            {upcoming.length === 0 ? (
              <EmptyState title="No upcoming tasks" description="All caught up — nothing due." />
            ) : (
              upcoming.map((t) => {
                const meeting = meetings.find((m) => m.id === t.meetingId)
                return (
                  <Link
                    key={t.id}
                    to={`/meetings/${t.meetingId}`}
                    className="card block p-[20px] text-left"
                  >
                    <div className="flex items-center gap-[16px]">
                      <Avatar name={t.assignee ?? '?'} size="sm" />
                      <div className="flex-1 min-w-0">
                        <div className="text-ink font-medium text-sm truncate">{t.title}</div>
                        <div className="text-[var(--color-ink-2)] text-xs truncate">
                          {meeting?.title ?? 'Unknown meeting'}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="num text-ink font-medium text-sm">
                          {format(new Date(t.dueDate!), 'MMM d')}
                        </div>
                        <div className="text-[var(--color-ink-2)] text-[var(--text-xs)]">Due</div>
                      </div>
                    </div>
                  </Link>
                )
              })
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
