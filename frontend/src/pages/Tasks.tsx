import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useAppSelector } from '@/store/hooks';
import { selectIsManagerOrLead } from '@/store/selectors/authSelectors';
import { taskService, meetingService } from '@/services';
import { Task, Meeting, CreateTaskRequest, MeetingPriority } from '@/types';
import { formatDate } from '@/utils';

const Tasks: React.FC = () => {
  const isManagerOrLead = useAppSelector(selectIsManagerOrLead);
  const userId = useAppSelector((state) => state.auth.user?.id);
  const activeTeamId = useAppSelector((state) => state.workspace.activeTeamId);

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [showTeamItems, setShowTeamItems] = useState(false);
  const [currentPage] = useState(1);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [showCompleteDialog, setShowCompleteDialog] = useState(false);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loadingMeetings, setLoadingMeetings] = useState(false);
  const [createForm, setCreateForm] = useState({
    meetingId: '',
    title: '',
    description: '',
    assignee: '',
    dueDate: '',
    priority: 'medium' as 'low' | 'medium' | 'high' | 'urgent',
  });
  const [createError, setCreateError] = useState<string | null>(null);

  const loadTasks = useCallback(async () => {
    try {
      setLoading(true);
      const response = await taskService.getTasks({
        page: currentPage,
        limit: 20,
        status: filterStatus === 'all' ? undefined : filterStatus,
        priority: filterPriority === 'all' ? undefined : filterPriority,
      });
      setTasks(response.data || []);
    } catch (error) {
      console.error('Failed to load tasks:', error);
    } finally {
      setLoading(false);
    }
  }, [currentPage, filterStatus, filterPriority]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  useEffect(() => {
    if (!showCreateModal) return;
    const fetchMeetings = async () => {
      try {
        setLoadingMeetings(true);
        const response = await meetingService.getMeetings({ limit: 100, status: 'completed', teamId: activeTeamId ?? undefined });
        setMeetings(response.data || []);
      } catch {
        setMeetings([]);
      } finally {
        setLoadingMeetings(false);
      }
    };
    fetchMeetings();
  }, [showCreateModal, activeTeamId]);

  const handleCreateFormChange = (field: keyof typeof createForm, value: string) => {
    setCreateForm((prev) => ({ ...prev, [field]: value }));
    setCreateError(null);
  };

  const resetCreateForm = () => {
    setCreateForm({
      meetingId: '',
      title: '',
      description: '',
      assignee: '',
      dueDate: '',
      priority: 'medium',
    });
    setCreateError(null);
  };

  const handleCreateTask = async () => {
    if (!createForm.meetingId) {
      setCreateError('Please select a meeting.');
      return;
    }
    if (!createForm.title.trim()) {
      setCreateError('Title is required.');
      return;
    }

    try {
      setCreating(true);
      setCreateError(null);

      const data: CreateTaskRequest = {
        meetingId: createForm.meetingId,
        title: createForm.title.trim(),
        description: createForm.description.trim() || undefined,
        assignee: createForm.assignee.trim() || undefined,
        dueDate: createForm.dueDate || undefined,
        priority: createForm.priority as MeetingPriority,
      };

      await taskService.createTask(data);
      setShowCreateModal(false);
      resetCreateForm();
      loadTasks();
    } catch (error: unknown) {
      setCreateError(error instanceof Error ? error.message : 'Failed to create task.');
    } finally {
      setCreating(false);
    }
  };

  const handleCompleteTask = async (id: string) => {
    setSelectedTaskId(id);
    setShowCompleteDialog(true);
  };

  const confirmCompleteTask = async () => {
    if (!selectedTaskId) return;

    try {
      await taskService.completeTask(selectedTaskId);
      setShowCompleteDialog(false);
      setSelectedTaskId(null);
      loadTasks();
    } catch (error) {
      console.error('Failed to complete task:', error);
    }
  };

  const filteredItems = tasks.filter((item) =>
    item.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const displayedItems = showTeamItems ? filteredItems : filteredItems.filter((item) => item.userId === userId);

  const isOverdue = (dueDate?: string | null) => {
    if (!dueDate) return false;
    return new Date(dueDate) < new Date();
  };

  const groupedItems = {
    overdue: displayedItems.filter(item => item.status !== 'completed' && isOverdue(item.dueDate)),
    today: displayedItems.filter(item => {
      if (item.status === 'completed' || !item.dueDate) return false;
      const today = new Date().setHours(0, 0, 0, 0);
      const due = new Date(item.dueDate).setHours(0, 0, 0, 0);
      return due === today;
    }),
    upcoming: displayedItems.filter(item => {
      if (item.status === 'completed' || !item.dueDate) return false;
      const today = new Date().setHours(0, 0, 0, 0);
      const due = new Date(item.dueDate).setHours(0, 0, 0, 0);
      return due > today;
    }),
    noDueDate: displayedItems.filter(item => item.status !== 'completed' && !item.dueDate),
    completed: displayedItems.filter(item => item.status === 'completed'),
  };

  return (
    <div className="flex-1 overflow-y-auto bg-background">
      <div className="max-w-5xl mx-auto p-4 sm:p-6">
        <div className="space-y-8">
          <ConfirmDialog
            isOpen={showCompleteDialog}
            onOpenChange={(open) => setShowCompleteDialog(open)}
            title="Mark task as complete?"
            description="Are you sure you want to mark this task as completed? This action can be undone from the completed tasks section."
            confirmText="Mark complete"
            cancelText="Cancel"
            onConfirm={confirmCompleteTask}
            onCancel={() => {
              setShowCompleteDialog(false);
              setSelectedTaskId(null);
            }}
          />

          {showCreateModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={() => { if (!creating) { setShowCreateModal(false); resetCreateForm(); } }}>
              <div className="w-full max-w-lg mx-4 rounded-xl border border-border bg-card" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between border-b border-border px-6 py-4">
                  <h2 className="font-medium text-lg">Create task</h2>
                  <button
                    className="text-muted-foreground hover:text-foreground transition-colors"
                    onClick={() => { setShowCreateModal(false); resetCreateForm(); }}
                    disabled={creating}
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                <div className="space-y-5 px-6 py-5">
                  {createError && (
                    <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                      {createError}
                    </div>
                  )}

                  <div>
                    <label htmlFor="task-meeting" className="block text-sm font-medium text-foreground mb-2">Meeting</label>
                    <select
                      id="task-meeting"
                      className="w-full rounded-lg border border-input bg-input-background pl-3 pr-10 py-2 text-sm outline-none focus:ring-2 focus:ring-ring appearance-none cursor-pointer"
                      style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'12\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23737373\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M6 9l6 6 6-6\'/%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center' }}
                      value={createForm.meetingId}
                      onChange={(e) => handleCreateFormChange('meetingId', e.target.value)}
                      disabled={creating}
                    >
                      <option value="">{loadingMeetings ? 'Loading meetings…' : 'Select a meeting'}</option>
                      {meetings.map((m) => (
                        <option key={m.id} value={m.id}>{m.title}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="task-title" className="block text-sm font-medium text-foreground mb-2">Title</label>
                    <Input
                      id="task-title"
                      value={createForm.title}
                      onChange={(e) => handleCreateFormChange('title', e.target.value)}
                      placeholder="What needs to be done?"
                      disabled={creating}
                    />
                  </div>

                  <div>
                    <label htmlFor="task-description" className="block text-sm font-medium text-foreground mb-2">Description</label>
                    <textarea
                      id="task-description"
                      className="w-full min-h-[80px] rounded-lg border border-input bg-input-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring resize-none"
                      value={createForm.description}
                      onChange={(e) => handleCreateFormChange('description', e.target.value)}
                      placeholder="Optional details…"
                      disabled={creating}
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="task-assignee" className="block text-sm font-medium text-foreground mb-2">Assignee</label>
                      <Input
                        id="task-assignee"
                        value={createForm.assignee}
                        onChange={(e) => handleCreateFormChange('assignee', e.target.value)}
                        placeholder="Person responsible"
                        disabled={creating}
                      />
                    </div>
                    <div>
                      <label htmlFor="task-due-date" className="block text-sm font-medium text-foreground mb-2">Due date</label>
                      <Input
                        id="task-due-date"
                        type="date"
                        value={createForm.dueDate}
                        onChange={(e) => handleCreateFormChange('dueDate', e.target.value)}
                        disabled={creating}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="task-priority" className="block text-sm font-medium text-foreground mb-2">Priority</label>
                    <select
                      id="task-priority"
                      className="w-full rounded-lg border border-input bg-input-background pl-3 pr-10 py-2 text-sm outline-none focus:ring-2 focus:ring-ring appearance-none cursor-pointer"
                      style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'12\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23737373\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M6 9l6 6 6-6\'/%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center' }}
                      value={createForm.priority}
                      onChange={(e) => handleCreateFormChange('priority', e.target.value)}
                      disabled={creating}
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                </div>
                <div className="flex justify-end gap-3 border-t border-border px-6 py-4">
                  <Button variant="outline" onClick={() => { setShowCreateModal(false); resetCreateForm(); }} disabled={creating}>
                    Cancel
                  </Button>
                  <Button onClick={handleCreateTask} isLoading={creating}>
                    {creating ? 'Creating…' : 'Create task'}
                  </Button>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-between items-center">
            <div>
              <h1 className="font-medium text-lg">Tasks</h1>
              <p className="text-sm text-muted-foreground">Track and manage all tasks extracted from your meetings.</p>
            </div>
            <Button onClick={() => { resetCreateForm(); setShowCreateModal(true); }}>
              Create task
            </Button>
          </div>

          <Card className="p-4">
            <div className="flex gap-2 items-center justify-between flex-wrap">
              <div className="flex gap-2">
                <div>
                  <label className="block text-xs font-medium text-foreground mb-2">Status</label>
                  <select
                    className="min-w-[140px] pl-3 pr-10 py-2 border border-input bg-input-background rounded-lg text-sm outline-none focus:ring-2 focus:ring-ring appearance-none cursor-pointer"
                    style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'12\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23737373\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M6 9l6 6 6-6\'/%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center' }}
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                  >
                    <option value="all">All</option>
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-foreground mb-2">Priority</label>
                  <select
                    className="min-w-[140px] pl-3 pr-10 py-2 border border-input bg-input-background rounded-lg text-sm outline-none focus:ring-2 focus:ring-ring appearance-none cursor-pointer"
                    style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'12\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23737373\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M6 9l6 6 6-6\'/%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center' }}
                    value={filterPriority}
                    onChange={(e) => setFilterPriority(e.target.value)}
                  >
                    <option value="all">All</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>

              {isManagerOrLead && (
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowTeamItems(false)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${!showTeamItems ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted'}`}
                  >
                    My items
                  </button>
                  <button
                    onClick={() => setShowTeamItems(true)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${showTeamItems ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted'}`}
                  >
                    Team items
                  </button>
                </div>
              )}
            </div>
          </Card>

          <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <span className="text-foreground font-medium">{displayedItems.length}</span> total
            </div>
            <div className="flex items-center gap-2">
              <span className="text-destructive font-medium">{groupedItems.overdue.length}</span> overdue
            </div>
            <div className="flex items-center gap-2">
              <span className="text-foreground font-medium">{groupedItems.upcoming.length + groupedItems.today.length}</span> in progress
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground font-medium">{groupedItems.completed.length}</span> completed
            </div>
          </div>

          <Card className="p-6">
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-foreground mb-3">Search</label>
                <Input
                  type="text"
                  placeholder="Search tasks…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-3">Status</label>
                <select
                  className="w-full pl-3 pr-10 py-2 border border-input bg-input-background rounded-lg text-sm outline-none focus:ring-2 focus:ring-ring appearance-none cursor-pointer"
                  style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'12\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23737373\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M6 9l6 6 6-6\'/%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center' }}
                  value={filterStatus}
                  onChange={(e) => {
                    setFilterStatus(e.target.value);
                  }}
                >
                  <option value="all">All status</option>
                  <option value="pending">Pending</option>
                  <option value="in-progress">In progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-3">Priority</label>
                <select
                  className="w-full pl-3 pr-10 py-2 border border-input bg-input-background rounded-lg text-sm outline-none focus:ring-2 focus:ring-ring appearance-none cursor-pointer"
                  style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'12\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23737373\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M6 9l6 6 6-6\'/%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center' }}
                  value={filterPriority}
                  onChange={(e) => {
                    setFilterPriority(e.target.value);
                  }}
                >
                  <option value="all">All priorities</option>
                  <option value="urgent">Urgent</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
            </div>
          </Card>

          {loading ? (
            <div className="flex items-center justify-center h-64">
              <LoadingSpinner size="lg" />
            </div>
          ) : (
            <div className="space-y-8">
              {groupedItems.overdue.length > 0 && (
                <div>
                  <h2 className="font-medium text-sm text-destructive mb-3 flex items-center gap-2">
                    Overdue ({groupedItems.overdue.length})
                  </h2>
                  <div className="space-y-3">
                    {groupedItems.overdue.map((item) => (
                      <Card key={item.id} className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h3 className="font-medium text-foreground">{item.title}</h3>
                            </div>
                            {item.description && (
                              <p className="text-sm text-muted-foreground mb-2">{item.description}</p>
                            )}
                            <div className="flex gap-4 text-sm text-muted-foreground">
                              {item.assignee && (
                                <span className="flex items-center gap-1">
                                  {item.assignee}
                                </span>
                              )}
                              {item.dueDate && (
                                <span className="flex items-center gap-1 text-destructive">
                                  {formatDate(item.dueDate)}
                                </span>
                              )}
                              {item.meetingId && (
                                <Link to={`/dashboard/meetings/${item.meetingId}`} className="flex items-center gap-1 hover:text-foreground">
                                  View meeting
                                </Link>
                              )}
                            </div>
                          </div>
                          <Button size="sm" onClick={() => handleCompleteTask(item.id)}>
                            Complete
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {groupedItems.today.length > 0 && (
                <div>
                  <h2 className="font-medium text-sm text-foreground mb-3 flex items-center gap-2">
                    Due today ({groupedItems.today.length})
                  </h2>
                  <div className="space-y-3">
                    {groupedItems.today.map((item) => (
                      <Card key={item.id} className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h3 className="font-medium text-foreground">{item.title}</h3>
                            </div>
                            {item.description && (
                              <p className="text-sm text-muted-foreground mb-2">{item.description}</p>
                            )}
                            <div className="flex gap-4 text-sm text-muted-foreground">
                              {item.meetingId && (
                                <Link to={`/dashboard/meetings/${item.meetingId}`} className="flex items-center gap-1 hover:text-foreground">
                                  View meeting
                                </Link>
                              )}
                            </div>
                          </div>
                          <Button size="sm" onClick={() => handleCompleteTask(item.id)}>
                            Complete
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {groupedItems.upcoming.length > 0 && (
                <div>
                  <h2 className="font-medium text-sm text-foreground mb-3 flex items-center gap-2">
                    Upcoming ({groupedItems.upcoming.length})
                  </h2>
                  <div className="space-y-3">
                    {groupedItems.upcoming.map((item) => (
                      <Card key={item.id} className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h3 className="font-medium text-foreground">{item.title}</h3>
                            </div>
                            {item.description && (
                              <p className="text-sm text-muted-foreground mb-2">{item.description}</p>
                            )}
                            <div className="flex gap-4 text-sm text-muted-foreground">
                              {item.dueDate && (
                                <span className="flex items-center gap-1">
                                  {formatDate(item.dueDate)}
                                </span>
                              )}
                              {item.meetingId && (
                                <Link to={`/dashboard/meetings/${item.meetingId}`} className="flex items-center gap-1 hover:text-foreground">
                                  View meeting
                                </Link>
                              )}
                            </div>
                          </div>
                          <Button size="sm" onClick={() => handleCompleteTask(item.id)}>
                            Complete
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {filteredItems.length === 0 && (
                <Card className="p-12 text-center">
                  <p className="text-sm text-muted-foreground">No tasks found.</p>
                  <p className="text-sm text-muted-foreground mt-2">Upload meetings to automatically extract tasks.</p>
                  <Link to="/dashboard/upload">
                    <Button className="mt-4">Upload meeting</Button>
                  </Link>
                </Card>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Tasks;
