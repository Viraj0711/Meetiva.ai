import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/Tabs'
import { toast } from 'sonner'
import { fetchMeetings, Meeting, MeetingStatus } from '@/lib/mockData'

type MeetingTab = 'all' | 'completed' | 'processing' | 'failed'

const STATUS_LABEL: Record<MeetingStatus, string> = {
  pending: 'Pending', uploading: 'Uploading', processing: 'Processing',
  transcribing: 'Transcribing', analyzing: 'Analyzing', completed: 'Completed', failed: 'Failed',
}
const STATUS_VARIANT: Record<MeetingStatus, 'default' | 'secondary' | 'destructive'> = {
  pending: 'default', uploading: 'secondary', processing: 'secondary',
  transcribing: 'secondary', analyzing: 'secondary', completed: 'default', failed: 'destructive',
}

const formatDate = (iso: string) => format(new Date(iso), 'MMM d, yyyy')

export default function Meetings() {
  const navigate = useNavigate()
  const [meetings, setMeetings] = useState<Meeting[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<MeetingTab>('all')

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      setMeetings(await fetchMeetings())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load meetings')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const visibleMeetings = meetings.filter((m) => tab === 'all' || m.status === tab)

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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-[24px] mb-[40px]">
        <div>
          <h1 className="font-display font-light tracking-display text-ink text-[var(--text-2xl)]">Meetings</h1>
          <p className="text-[var(--color-ink-2)] text-sm mt-[8px]">
            All your meetings and their processing status.
          </p>
        </div>
        <Button onClick={() => toast('Upload audio to create a new meeting')}>
          New meeting
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-[20px] mb-[24px]">
        <h2 className="font-display font-light tracking-display text-ink text-xl">Meetings</h2>
        <Tabs defaultValue="all" onValueChange={(value) => setTab(value as MeetingTab)}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
            <TabsTrigger value="processing">Processing</TabsTrigger>
            <TabsTrigger value="failed">Failed</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {visibleMeetings.length === 0 ? (
        <EmptyState
          title={tab === 'all' ? 'No meetings yet' : `No ${tab} meetings`}
          description={tab === 'all'
            ? 'Upload a recording to create your first meeting.'
            : `There are no ${tab} meetings right now.`}
          action={
            <Button onClick={() => toast('Upload audio to create a new meeting')}>
              New meeting
            </Button>
          }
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
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {visibleMeetings.map((m) => (
                <tr
                  key={m.id}
                  onClick={() => navigate(`/meetings/${m.id}`)}
                  className="cursor-pointer"
                >
                  <td className="px-4 text-ink font-medium">{m.title}</td>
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
    </div>
  )
}
