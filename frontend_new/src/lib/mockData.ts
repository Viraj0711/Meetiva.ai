import { api } from '@/lib/api'

// ── Types mirroring the backend models (shared/src/*.types.ts) ──────────────────────

export type MeetingStatus =
  | 'pending' | 'uploading' | 'processing' | 'transcribing' | 'analyzing' | 'completed' | 'failed'
export type MeetingPriority = 'low' | 'medium' | 'high' | 'urgent'
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled'
export type Sentiment = 'positive' | 'neutral' | 'negative'

export interface Meeting {
  id: string
  title: string
  description?: string | null
  status: MeetingStatus
  priority: MeetingPriority
  audioUrl?: string | null
  duration?: number | null
  participants: string[]
  processingProgress?: number | null
  userId?: string
  createdAt: string
  updatedAt: string
  completedAt?: string | null
}

export interface Task {
  id: string
  meetingId: string
  title: string
  description?: string | null
  assignee?: string | null
  dueDate?: string | null
  priority: MeetingPriority
  status: TaskStatus
  tags: string[]
  createdAt: string
  updatedAt: string
  completedAt?: string | null
  userId?: string
}

export interface TranscriptSegment {
  id?: string
  speaker: string
  text: string
  startTime: number
  endTime: number
  confidence: number
}

export interface Transcript {
  id: string
  meetingId: string
  segments: TranscriptSegment[]
  fullText: string
  language: string
  createdAt: string
}

export interface MeetingSummary {
  id: string
  meetingId: string
  executiveSummary: string
  fullSummary?: string
  minutesContent?: string
  keyPoints: string[]
  decisions: string[]
  openQuestions: string[]
  sentiment: Sentiment
  createdAt: string
}

export interface PaginatedResponse<T> {
  data: T[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
}

// ── Fixtures ─────────────────────────────────────────────────────────────────────────

export const MEETINGS: Meeting[] = [
  {
    id: 'm1',
    title: 'Q3 Product Roadmap Review',
    description: 'Quarterly roadmap review with the product and engineering leads.',
    status: 'completed',
    priority: 'high',
    duration: 48,
    participants: ['Sarah Lin', 'Marcus Okoro', 'Priya Nair'],
    createdAt: '2026-12-01T09:00:00Z',
    updatedAt: '2026-12-01T09:48:00Z',
    completedAt: '2026-12-01T09:48:00Z',
  },
  {
    id: 'm2',
    title: 'Weekly Engineering Sync',
    status: 'completed',
    priority: 'medium',
    duration: 30,
    participants: ['Sarah Lin', 'David Kim'],
    createdAt: '2026-12-03T10:00:00Z',
    updatedAt: '2026-12-03T10:30:00Z',
    completedAt: '2026-12-03T10:30:00Z',
  },
  {
    id: 'm3',
    title: 'Customer Onboarding Kickoff',
    status: 'processing',
    priority: 'high',
    duration: null,
    processingProgress: 65,
    participants: ['Priya Nair', 'David Kim'],
    createdAt: '2026-12-04T14:00:00Z',
    updatedAt: '2026-12-04T14:00:00Z',
  },
  {
    id: 'm4',
    title: 'Design Sprint Retro',
    status: 'failed',
    priority: 'low',
    duration: 45,
    participants: ['Priya Nair'],
    createdAt: '2026-11-28T11:00:00Z',
    updatedAt: '2026-11-28T11:45:00Z',
  },
  {
    id: 'm5',
    title: 'Q4 Budget Planning Session',
    status: 'completed',
    priority: 'urgent',
    duration: 90,
    participants: ['Sarah Lin', 'Marcus Okoro'],
    createdAt: '2026-11-26T13:00:00Z',
    updatedAt: '2026-11-26T14:30:00Z',
    completedAt: '2026-11-26T14:30:00Z',
  },
]

export const TASKS: Task[] = [
  {
    id: 't1', meetingId: 'm1', title: 'Draft Q3 roadmap document',
    assignee: 'Sarah Lin', dueDate: '2026-12-08', priority: 'high', status: 'pending', tags: ['documentation'],
    createdAt: '2026-12-01T09:48:00Z', updatedAt: '2026-12-01T09:48:00Z',
  },
  {
    id: 't2', meetingId: 'm1', title: 'Share roadmap with stakeholders',
    assignee: 'Marcus Okoro', dueDate: '2026-12-10', priority: 'medium', status: 'in_progress', tags: ['communication'],
    createdAt: '2026-12-01T09:48:00Z', updatedAt: '2026-12-02T11:20:00Z',
  },
  {
    id: 't3', meetingId: 'm3', title: 'Finish onboarding checklist',
    assignee: 'Priya Nair', dueDate: '2026-12-07', priority: 'urgent', status: 'pending', tags: ['onboarding'],
    createdAt: '2026-12-04T14:00:00Z', updatedAt: '2026-12-04T14:00:00Z',
  },
  {
    id: 't4', meetingId: 'm2', title: 'Update sprint board',
    assignee: 'David Kim', dueDate: '2026-12-06', priority: 'low', status: 'completed', tags: ['process'],
    createdAt: '2026-12-03T10:30:00Z', updatedAt: '2026-12-03T16:00:00Z', completedAt: '2026-12-03T16:00:00Z',
  },
  {
    id: 't5', meetingId: 'm5', title: 'Finalize Q4 budget',
    assignee: 'Sarah Lin', dueDate: '2026-11-30', priority: 'urgent', status: 'cancelled', tags: ['budget'],
    createdAt: '2026-11-26T14:30:00Z', updatedAt: '2026-11-27T09:00:00Z',
  },
]

const TRANSCRIPTS: Record<string, Transcript> = {
  m1: {
    id: 'tr1', meetingId: 'm1',
    segments: [
      { speaker: 'Sarah Lin', text: 'Thanks everyone for joining. Let me walk through the Q3 roadmap and where we landed on each item.', startTime: 0, endTime: 27, confidence: 0.96 },
      { speaker: 'Marcus Okoro', text: 'From engineering the biggest risk is the onboarding migration — we need the design specs before we can estimate.', startTime: 28, endTime: 61, confidence: 0.94 },
      { speaker: 'Priya Nair', text: 'I can have the design specs ready by Friday, and I\'ll share the prototype link with Marcus directly.', startTime: 62, endTime: 89, confidence: 0.91 },
      { speaker: 'Sarah Lin', text: 'Great. Let\'s confirm the launch date for mid-October and assign the onboarding redesign as the top priority.', startTime: 90, endTime: 121, confidence: 0.97 },
    ],
    fullText: 'Thanks everyone for joining. Let me walk through the Q3 roadmap and where we landed on each item. From engineering the biggest risk is the onboarding migration — we need the design specs before we can estimate. I can have the design specs ready by Friday, and I\'ll share the prototype link with Marcus directly. Great. Let\'s confirm the launch date for mid-October and assign the onboarding redesign as the top priority.',
    language: 'en',
    createdAt: '2026-12-01T09:48:00Z',
  },
}

const SUMMARIES: Record<string, MeetingSummary> = {
  m1: {
    id: 's1', meetingId: 'm1',
    executiveSummary: 'The team reviewed the Q3 roadmap, confirmed a mid-October launch, identified the onboarding migration as the top engineering risk, and assigned the onboarding redesign as the top priority.',
    fullSummary: 'Q3 Product Roadmap Review — held on December 1, 2026 with Sarah Lin, Marcus Okoro, and Priya Nair. The team walked through each roadmap item and agreed on the following: the launch date is confirmed for mid-October; the onboarding migration is the biggest engineering risk and requires design specs before estimation; Priya will deliver the design specs by Friday and share the prototype with Marcus. The onboarding redesign was assigned as the top priority for the coming sprint. Sentiment across the meeting was positive.',
    minutesContent: '# Q3 Product Roadmap Review\n\n**Date:** December 1, 2026\n**Attendees:** Sarah Lin, Marcus Okoro, Priya Nair\n\n## Decisions\n- Launch date confirmed for mid-October\n- Onboarding redesign is the top priority for the next sprint\n- Design specs due Friday; prototype to be shared with Marcus\n\n## Action Items\n- Draft Q3 roadmap document — Sarah Lin — due Dec 8\n- Share roadmap with stakeholders — Marcus Okoro — due Dec 10\n- Finish onboarding checklist — Priya Nair — due Dec 7',
    keyPoints: [
      'Launch date confirmed for mid-October',
      'Onboarding migration flagged as the top engineering risk',
      'Onboarding redesign assigned as top priority',
      'Design specs due Friday',
    ],
    decisions: [
      'Ship the onboarding flow by October 15',
      'Pause the enterprise SSO initiative until Q4',
    ],
    openQuestions: [
      'Who owns the analytics dashboard long-term?',
      'Is the design agency contracted through Q4?',
    ],
    sentiment: 'positive',
    createdAt: '2026-12-01T09:48:00Z',
  },
}

// ── Data layer ───────────────────────────────────────────────────────────────────────
// Reads go through @/lib/api and fall back to fixtures when the backend is
// unavailable, so the pages work standalone while staying wired to the real
// client for when a backend is running. Mutations update fixtures optimistically.

const DELAY = 450
const delay = (ms = DELAY) => new Promise((resolve) => setTimeout(resolve, ms))

// axios types the response as T, but at runtime it is an AxiosResponse whose
// `.data` holds the body. This helper normalises both sides.
async function request<T>(url: string): Promise<T> {
  const response = await api.get<T>(url)
  return (response as unknown as { data: T }).data
}

export async function fetchMeetings(): Promise<Meeting[]> {
  await delay()
  try {
    return (await request<PaginatedResponse<Meeting>>('/meetings')).data ?? []
  } catch {
    return [...MEETINGS]
  }
}

export async function fetchMeeting(id: string): Promise<Meeting | null> {
  await delay()
  try {
    return await request<Meeting>(`/meetings/${encodeURIComponent(id)}`)
  } catch {
    return MEETINGS.find((m) => m.id === id) ?? null
  }
}

export async function fetchTranscript(meetingId: string): Promise<Transcript | null> {
  await delay()
  try {
    return await request<Transcript>(`/meetings/${encodeURIComponent(meetingId)}/transcript`)
  } catch {
    return TRANSCRIPTS[meetingId] ?? null
  }
}

export async function fetchSummary(meetingId: string): Promise<MeetingSummary | null> {
  await delay()
  try {
    return await request<MeetingSummary>(`/meetings/${encodeURIComponent(meetingId)}/summary`)
  } catch {
    return SUMMARIES[meetingId] ?? null
  }
}

export async function fetchTasks(): Promise<Task[]> {
  await delay()
  try {
    return (await request<PaginatedResponse<Task>>('/action-items')).data ?? []
  } catch {
    return [...TASKS]
  }
}

export async function fetchTasksForMeeting(meetingId: string): Promise<Task[]> {
  await delay()
  try {
    return (await request<PaginatedResponse<Task>>(`/action-items?meetingId=${encodeURIComponent(meetingId)}`)).data ?? []
  } catch {
    return [...TASKS].filter((t) => t.meetingId === meetingId)
  }
}

export async function completeTask(id: string): Promise<Task | null> {
  const task = TASKS.find((t) => t.id === id)
  if (!task) return null
  task.status = 'completed'
  task.completedAt = new Date().toISOString()
  return { ...task }
}

export async function deleteTask(id: string): Promise<boolean> {
  const index = TASKS.findIndex((t) => t.id === id)
  if (index === -1) return false
  TASKS.splice(index, 1)
  return true
}

export async function deleteMeeting(id: string): Promise<boolean> {
  const index = MEETINGS.findIndex((m) => m.id === id)
  if (index === -1) return false
  MEETINGS.splice(index, 1)
  return true
}
