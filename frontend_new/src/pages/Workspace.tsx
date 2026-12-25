import React, { useCallback, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Mail, Users, Clock, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Badge,
  Avatar,
  Input,
  Select,
  EmptyState,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  ConfirmDialog,
} from '@/components/ui';

type Role = 'MANAGER' | 'LEAD' | 'MEMBER';

interface TeamMember {
  userId: string;
  name: string;
  email: string;
  role: Role;
  joinedAt: string;
}

interface Team {
  id: string;
  name: string;
}

interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  subscriptionTier: string;
}

const inviteSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  role: z.enum(['LEAD', 'MEMBER']),
});
type InviteForm = z.infer<typeof inviteSchema>;

const tierLabels: Record<string, string> = { FREE: 'Free', TEAM: 'Team', ENTERPRISE: 'Enterprise' };
const tierVariants: Record<string, 'default' | 'success' | 'destructive' | 'outline' | 'accent'> = {
  FREE: 'default',
  TEAM: 'accent',
  ENTERPRISE: 'success',
};

const roleLabels: Record<Role, string> = { MANAGER: 'Manager', LEAD: 'Lead', MEMBER: 'Member' };

const Workspace: React.FC = () => {
  const [team, setTeam] = useState<Team | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [calendarConnected, setCalendarConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteSubmitting, setInviteSubmitting] = useState(false);
  const [removeLoading, setRemoveLoading] = useState<string | null>(null);
  const [transferLoading, setTransferLoading] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<{ userId: string; name: string } | null>(null);
  const [confirmTransfer, setConfirmTransfer] = useState<{ userId: string; name: string } | null>(null);

  const currentMember = members.find((m) => m.userId === user?.id);
  const canManage = currentMember ? currentMember.role === 'LEAD' || currentMember.role === 'MANAGER' : false;

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [teamsRes, meRes, calRes] = await Promise.all([
        api.get<{ teams: Team[] }>('/teams'),
        api.get<User>('/auth/me'),
        api.get<{ data: { connected: boolean } }>('/calendar/status'),
      ]);
      setUser(meRes.data);
      const teams = teamsRes.data.teams;
      if (teams.length > 0) {
        setTeam(teams[0]);
        const membersRes = await api.get<{ members: TeamMember[] }>(`/teams/${teams[0].id}/members`);
        setMembers(membersRes.data.members);
      }
      setCalendarConnected(calRes.data.data.connected);
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message
        || (error as { message?: string })?.message
        || 'Failed to load workspace.';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<InviteForm>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: '', role: 'MEMBER' },
  });

  const onInvite = async (data: InviteForm) => {
    if (!team) return;
    setInviteSubmitting(true);
    try {
      await api.post(`/teams/${team.id}/invite`, { email: data.email, role: data.role });
      toast.success(`Invitation sent to ${data.email}.`);
      reset({ email: '', role: 'MEMBER' });
      setInviteOpen(false);
      load();
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message
        || (error as { message?: string })?.message
        || 'Invite failed.';
      toast.error(message);
    } finally {
      setInviteSubmitting(false);
    }
  };

  const handleRemove = (member: TeamMember) => {
    if (member.userId === user?.id) {
      toast.error('You cannot remove yourself.');
      return;
    }
    setConfirmRemove({ userId: member.userId, name: member.name });
  };

  const doRemove = async () => {
    if (!team || !confirmRemove) return;
    setRemoveLoading(confirmRemove.userId);
    try {
      await api.delete(`/teams/${team.id}/members/${confirmRemove.userId}`);
      toast.success(`${confirmRemove.name} removed.`);
      setConfirmRemove(null);
      load();
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message
        || (error as { message?: string })?.message
        || 'Remove failed.';
      toast.error(message);
    } finally {
      setRemoveLoading(null);
    }
  };

  const handleTransfer = (member: TeamMember) => {
    if (!canManage) {
      toast.error('Only a team lead can transfer ownership.');
      return;
    }
    if (member.role === 'LEAD') {
      toast.error(`${member.name} is already the lead.`);
      return;
    }
    setConfirmTransfer({ userId: member.userId, name: member.name });
  };

  const doTransfer = async () => {
    if (!team || !confirmTransfer) return;
    setTransferLoading(confirmTransfer.userId);
    try {
      await api.patch(`/teams/${team.id}/members/${confirmTransfer.userId}`, { role: 'LEAD' });
      toast.success(`Ownership transferred to ${confirmTransfer.name}.`);
      setConfirmTransfer(null);
      load();
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message
        || (error as { message?: string })?.message
        || 'Transfer failed.';
      toast.error(message);
    } finally {
      setTransferLoading(null);
    }
  };

  const handleConnectGoogle = async () => {
    try {
      const res = await api.post<{ authUrl: string }>('/auth/google/init');
      window.location.href = res.data.authUrl;
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message
        || (error as { message?: string })?.message
        || 'Unable to start Google Calendar connection.';
      toast.error(message);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-paper)]">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--color-accent)]" />
      </div>
    );
  }

  if (!team) {
    return (
      <div className="min-h-screen bg-[var(--color-paper)] text-[var(--color-ink)]">
        <div className="mx-auto max-w-4xl p-6">
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title="No team yet"
            description="Create or join a team to manage members and integrations."
          />
        </div>
      </div>
    );
  }

  const rawTier = user?.subscriptionTier;
  const tierLabel = rawTier ? tierLabels[rawTier] : 'Free';
  const tierVariant = rawTier ? (tierVariants[rawTier] ?? 'default') : 'default';

  return (
    <div className="min-h-screen bg-[var(--color-paper)] text-[var(--color-ink)]">
      <div className="mx-auto max-w-4xl p-6">
        {/* Team header */}
        <Card className="mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">Team Workspace</h1>
              <p className="text-sm text-[var(--color-ink-2)]">{team.name}</p>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant={tierVariant} size="sm">
                {tierLabel} plan
              </Badge>
              <Badge variant="default" size="sm">
                {members.length} members
              </Badge>
            </div>
          </div>
        </Card>

        {/* Invite + members */}
        <div className="flex flex-col lg:flex-row gap-6">
          <div className="flex-1">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-4">
                <div>
                  <CardTitle>Members</CardTitle>
                  <CardDescription>{members.length} member{members.length !== 1 ? 's' : ''} in {team.name}</CardDescription>
                </div>
                <Button size="sm" onClick={() => setInviteOpen(true)} disabled={!canManage}>
                  <Plus className="mr-2 h-4 w-4" /> Invite member
                </Button>
              </CardHeader>
              <CardContent>
                {members.length === 0 ? (
                  <EmptyState
                    icon={<Mail className="h-6 w-6" />}
                    title="No members yet"
                    description="Invite your first teammate to collaborate on meetings."
                    action={
                      <Button size="sm" onClick={() => setInviteOpen(true)} disabled={!canManage}>
                        Invite member
                      </Button>
                    }
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left tbody">
                      <thead>
                        <tr>
                          <th className="w-12">Avatar</th>
                          <th>Name</th>
                          <th className="text-[var(--color-ink)]">Email</th>
                          <th className="text-[var(--color-ink)]">Role</th>
                          <th className="text-[var(--color-ink)]">Status</th>
                          <th className="text-right w-40">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {members.map((member) => (
                          <tr key={member.userId}>
                            <td className="w-12">
                              <Avatar
                                size="sm"
                                name={member.name}
                                src={member.userId === user?.id ? user?.avatar : undefined}
                              />
                            </td>
                            <td className="font-medium text-[var(--color-ink)]">
                              {member.name}{member.userId === user?.id ? ' (you)' : ''}
                            </td>
                            <td className="text-[var(--color-ink-2)]">{member.email}</td>
                            <td>
                              <Badge variant="outline" size="sm">
                                {roleLabels[member.role]}
                              </Badge>
                            </td>
                            <td>
                              <Badge
                                variant={member.userId === user?.id ? 'success' : 'default'}
                                size="sm"
                              >
                                {member.userId === user?.id ? 'You' : 'Active'}
                              </Badge>
                            </td>
                            <td className="text-right">
                              {canManage && (
                                <div className="flex items-center justify-end gap-2">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleTransfer(member)}
                                    disabled={member.role === 'LEAD' || transferLoading === member.userId}
                                  >
                                    {transferLoading === member.userId ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                      'Transfer ownership'
                                    )}
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => handleRemove(member)}
                                    disabled={removeLoading === member.userId}
                                  >
                                    {removeLoading === member.userId ? 'Removing...' : 'Remove'}
                                  </Button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Integrations sidebar */}
          <div className="w-full lg:w-72">
            <Card>
              <CardHeader>
                <CardTitle>Integrations</CardTitle>
                <CardDescription>Connect external services to {team.name}.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-3 rounded-[var(--radius-card)] border border-[var(--color-rule-2)] bg-[color-mix(in_oklab,var(--color-paper-2)30%,transparent)]">
                  <div>
                    <div className="font-medium text-[var(--color-ink)]">Google Calendar</div>
                    <div className="text-xs text-[var(--color-ink-2)]">Sync meetings and reminders</div>
                  </div>
                  <Badge variant={calendarConnected ? 'success' : 'default'} size="sm">
                    {calendarConnected ? 'Connected' : 'Not connected'}
                  </Badge>
                </div>
                {calendarConnected ? (
                  <Button variant="outline" size="sm" className="w-full">
                    <Clock className="mr-2 h-4 w-4" /> Sync now
                  </Button>
                ) : (
                  <Button size="sm" className="w-full" onClick={handleConnectGoogle} disabled={!canManage}>
                    <Plus className="mr-2 h-4 w-4" /> Connect Google Calendar
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Invite dialog */}
        <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
          <DialogContent className="w-full max-w-md" onClose={() => setInviteOpen(false)}>
            <DialogHeader>
              <DialogTitle>Invite member</DialogTitle>
              <DialogDescription>Invite a teammate to join {team.name}.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit(onInvite)} className="space-y-4 pt-6">
              <Input
                label="Email address"
                placeholder="teammate@example.com"
                error={errors.email?.message}
                {...register('email')}
              />
              <Select
                label="Role"
                options={[
                  { value: 'MEMBER', label: 'Member' },
                  { value: 'LEAD', label: 'Lead' },
                ]}
                error={errors.role?.message}
                {...register('role')}
              />
              <DialogFooter>
                <Button variant="outline" onClick={() => { setInviteOpen(false); reset(); }}>
                  Cancel
                </Button>
                <Button variant="primary" type="submit" isLoading={inviteSubmitting} disabled={inviteSubmitting}>
                  Send invite
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <ConfirmDialog
          open={confirmRemove !== null}
          onOpenChange={(v) => {
            if (!v) setConfirmRemove(null);
          }}
          title="Remove member"
          description={confirmRemove ? `Remove ${confirmRemove.name} from the team? This cannot be undone.` : undefined}
          confirmText="Remove"
          cancelText="Cancel"
          variant="destructive"
          onConfirm={doRemove}
          isLoading={removeLoading !== null}
        />

        <ConfirmDialog
          open={confirmTransfer !== null}
          onOpenChange={(v) => {
            if (!v) setConfirmTransfer(null);
          }}
          title="Transfer ownership"
          description={confirmTransfer ? `Make ${confirmTransfer.name} the team lead. You will become a member.` : undefined}
          confirmText="Transfer"
          cancelText="Cancel"
          onConfirm={doTransfer}
          isLoading={transferLoading !== null}
        />
      </div>
    </div>
  );
};

export default Workspace;
