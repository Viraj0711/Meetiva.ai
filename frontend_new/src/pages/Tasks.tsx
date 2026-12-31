import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Select'
import { Badge } from '@/components/ui/Badge'
import { Avatar } from '@/components/ui/Avatar'
import { EmptyState } from '@/components/ui/EmptyState'
import { toast } from 'sonner'
import {
  fetchTasks,
  fetchMeetings,
  Task,
  TaskStatus,
  MeetingPriority,
  Meeting,
  completeTask,
  deleteTask,
} from '@/lib/mockData'

type StatusFilter = 'all' | TaskStatus
type PriorityFilter = 'all' | MeetingPriority

const PRIORITY_VARIANT: Record<MeetingPriority, 'default' | 'secondary' | 'destructive'> = {
  low: 'default', medium: 'secondary', high: 'default', urgent: 'destructive',
}
const STATUS_VARIANT: Record<TaskStatus, 'default' | 'secondary' | 'destructive'> = {
  pending: 'default', in_progress: 'secondary', completed: 'default', cancelled: 'destructive',
}

export default function Tasks() {
  const navigate = useNavigate()
  const [tasks, setTasks] = useState<Task[]>([])
  const [meetings, setMeetings] = useState<Meeting[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all')
  const [selected, setSelected] = useState<Set<string>>(new Set())

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const [t, m] = await Promise.all([fetchTasks(), fetchMeetings()])
      setTasks(t)
      setMeetings(m)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tasks')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const meetingById = Object.fromEntries(meetings.map((m) => [m.id, m]))
  const filtered = tasks
    .filter(
      (t) =>
        (statusFilter === 'all' || t.status === statusFilter) &&
        (priorityFilter === 'all' || t.priority === priorityFilter),
    )
    .sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return 0
      if (!a.dueDate) return 1
      if (!b.dueDate) return -1
      return a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0
    })

  const isAll = filtered.length > 0 && filtered.every((t) => selected.has(t.id))

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const toggleAll = () => {
    if (isAll) {
      setSelected(new Set())
    } else {
      setSelected(new Set(filtered.map((t) => t.id)))
    }
  }

  const bulkComplete = async () => {
    await Promise.all([...selected].map((id) => completeTask(id)))
    setTasks((prev) =>
      prev.map((t) =>
        selected.has(t.id)
          ? { ...t, status: 'completed' as TaskStatus, completedAt: new Date().toISOString() }
          : t,
      ),
    )
    setSelected(new Set())
    toast('Marked selected tasks complete')
  }

  const bulkDelete = async () => {
    await Promise.all([...selected].map((id) => deleteTask(id)))
    setTasks((prev) => prev.filter((t) => !selected.has(t.id)))
    setSelected(new Set())
    toast('Deleted selected tasks')
  }

  if (loading) {
    return (
      <div className="container py-[80px] flex flex-col items-center gap-[16px] text-[var(--color-ink-2)]">
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" stroke="currentColor" strokeWidth="4" />
        </svg>
        <p className="text-sm">Loading tasks…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container py-[80px]">
        <EmptyState
          title="Could not load tasks"
          description={error}
          action={<Button onClick={load}>Try again</Button>}
        />
      </div>
    )
  }

  return (
    <div className="container py-[40px] lg:py-[80px]">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-[24px] mb-[32px]">
        <div>
          <h1 className="font-display font-light tracking-display text-ink text-[var(--text-2xl)]">Tasks</h1>
          <p className="text-[var(--color-ink-2)] text-sm mt-[8px]">
            Your action items across all meetings.
          </p>
        </div>
        <div className="flex gap-[12px]">
          <Button disabled={selected.size === 0} onClick={bulkComplete}>
            Mark complete
          </Button>
          <Button variant="outline" disabled={selected.size === 0} onClick={bulkDelete}>
            Delete
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-[20px] mb-[24px]">
        <Select
          label="Status"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
          options={[
            { value: 'all', label: 'All statuses' },
            { value: 'pending', label: 'Pending' },
            { value: 'in_progress', label: 'In progress' },
            { value: 'completed', label: 'Completed' },
            { value: 'cancelled', label: 'Cancelled' },
          ]}
        />
        <Select
          label="Priority"
          value={priorityFilter}
          onChange={(event) => setPriorityFilter(event.target.value as PriorityFilter)}
          options={[
            { value: 'all', label: 'All priorities' },
            { value: 'low', label: 'Low' },
            { value: 'medium', label: 'Medium' },
            { value: 'high', label: 'High' },
            { value: 'urgent', label: 'Urgent' },
          ]}
        />
      </div>

      {selected.size > 0 && (
        <div className="mb-[20px] flex items-center gap-[12px]">
          <span className="text-[var(--color-ink-2)] text-sm">{selected.size} selected</span>
          <Button variant="outline" onClick={() => setSelected(new Set())}>
            Clear
          </Button>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          title="No tasks yet"
          description="Your action items will appear here once meetings are processed."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full tbody border-collapse">
            <thead>
              <tr className="text-[var(--color-muted)] text-xs">
                <th className="w-[10px]">
                  <input type="checkbox" checked={isAll} onChange={toggleAll} />
                </th>
                <th className="w-[26%]">Task</th>
                <th className="w-[20%]">Meeting</th>
                <th className="w-[17%]">Assignee</th>
                <th className="w-[14%] num">Due date</th>
                <th className="w-[13%]">Priority</th>
                <th className="w-[12%]">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => {
                const meeting = meetingById[t.meetingId]
                const checked = selected.has(t.id)
                return (
                  <tr
                    key={t.id}
                    onClick={() => {
                      if (!checked) navigate(`/meetings/${t.meetingId}`)
                    }}
                    className="cursor-pointer"
                  >
                    <td className="w-[10px]">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(event) => {
                          event.stopPropagation()
                          toggle(t.id)
                        }}
                      />
                    </td>
                    <td className="text-ink font-medium text-sm">{t.title}</td>
                    <td className="text-[var(--color-ink-2)] text-sm">
                      {meeting?.title ?? 'Unknown meeting'}
                    </td>
                    <td className="text-[var(--color-ink-2)] text-sm">
                      <div className="flex items-center gap-[10px]">
                        <Avatar name={t.assignee ?? '?'} size="sm" />
                        <span className="truncate">{t.assignee ?? 'Unassigned'}</span>
                      </div>
                    </td>
                    <td className="num text-[var(--color-ink-2)] text-sm">
                      {t.dueDate ? format(new Date(t.dueDate), 'MMM d, yyyy') : '—'}
                    </td>
                    <td className="text-sm">
                      <Badge variant={PRIORITY_VARIANT[t.priority]}>
                        {t.priority.charAt(0).toUpperCase() + t.priority.slice(1)}
                      </Badge>
                    </td>
                    <td className="text-sm">
                      <Badge variant={STATUS_VARIANT[t.status]}>
                        {t.status.replace('_', ' ')}
                      </Badge>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
