import React, { useCallback, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, CreditCard, Trash2, Loader2 } from 'lucide-react';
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
  Progress,
  Toggle,
  PasswordInput,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui';

interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  subscriptionTier: string;
}

interface Subscription {
  tier: string;
  meetingCountThisMonth: number;
  monthlyLimit: number;
}

const profileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.'),
  email: z.string().email('Enter a valid email address.'),
});
type ProfileForm = z.infer<typeof profileSchema>;

const passwordSchema = z
  .object({
    currentPassword: z.string().optional(),
    newPassword: z.string().min(8, 'New password must be at least 8 characters.'),
    confirmPassword: z.string().min(8, 'Confirm your new password.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });
type PasswordForm = z.infer<typeof passwordSchema>;

const notificationKeys = [
  { key: 'dailyDigest', label: 'Daily digest', description: 'Receive a daily summary of your meetings and action items.' },
  { key: 'overdueTasks', label: 'Overdue tasks', description: 'Get notified when a task becomes overdue.' },
  { key: 'meetingReminders', label: 'Meeting reminders', description: 'Get reminded before upcoming meetings start.' },
] as const;

const Settings: React.FC = () => {
  const [tab, setTab] = useState<string>('profile');

  const [user, setUser] = useState<User | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [notificationPrefs, setNotificationPrefs] = useState<Record<string, boolean>>({
    dailyDigest: true,
    overdueTasks: true,
    meetingReminders: true,
  });

  // Profile form
  const {
    register: registerProfile,
    handleSubmit: handleSubmitProfile,
    formState: { errors: profileErrors, isSubmitting: profileSubmitting },
    setValue: setProfileValue,
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: '', email: '' },
  });

  // Password form
  const {
    register: registerPassword,
    handleSubmit: handleSubmitPassword,
    formState: { errors: passwordErrors, isSubmitting: passwordSubmitting },
    reset: resetPassword,
  } = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  // Delete account dialog
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [meRes, subRes] = await Promise.all([api.get<User>('/auth/me'), api.get<Subscription>('/auth/subscription')]);
      setUser(meRes.data);
      setSubscription(subRes.data);
      setProfileValue('name', meRes.data.name);
      setProfileValue('email', meRes.data.email);
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message
        || (error as { message?: string })?.message
        || 'Failed to load settings.';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [setProfileValue]);

  React.useEffect(() => {
    load();
  }, [load]);

  const onProfileSubmit = async (data: ProfileForm) => {
    if (!user) return;
    try {
      await api.patch<User>('/auth/me', { name: data.name, email: data.email });
      setUser({ ...user, name: data.name, email: data.email });
      toast.success('Profile saved.');
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message
        || (error as { message?: string })?.message
        || 'Profile save failed.';
      toast.error(message);
    }
  };

  const onPasswordSubmit = async (data: PasswordForm) => {
    try {
      await api.post('/auth/change-password', {
        currentPassword: data.currentPassword || undefined,
        newPassword: data.newPassword,
      });
      toast.success('Password updated.');
      resetPassword();
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message
        || (error as { message?: string })?.message
        || 'Password change failed.';
      toast.error(message);
    }
  };

  const handleNotificationToggle = (key: string) => {
    setNotificationPrefs((prev) => {
      const updated = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem('meetiva_notification_prefs', JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }
      return updated;
    });
    toast.success('Notification preferences updated.');
  };

  const handleUpgrade = async () => {
    try {
      await api.post('/auth/admin/set-tier', { tier: 'TEAM' });
      toast.success('Subscription upgraded to Team.');
      load();
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message
        || (error as { message?: string })?.message
        || 'Upgrade failed.';
      toast.error(message);
    }
  };

  const handleDelete = async () => {
    setDeleteSubmitting(true);
    try {
      await api.delete('/auth/me', { data: { password: deletePassword } });
      toast.success('Account deleted.');
      setDeleteOpen(false);
      setDeletePassword('');
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message
        || (error as { message?: string })?.message
        || 'Account deletion failed.';
      toast.error(message);
    } finally {
      setDeleteSubmitting(false);
    }
  };

  const planLabel = subscription?.tier ? String(subscription.tier).charAt(0).toUpperCase() + String(subscription.tier).slice(1).toLowerCase() : 'Free';
  const meetingsRemaining = subscription && subscription.monthlyLimit ? subscription.monthlyLimit - subscription.meetingCountThisMonth : 0;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-paper)]">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--color-accent)]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-paper)] text-[var(--color-ink)]">
      <div className="mx-auto max-w-3xl p-6">
        <div className="flex items-center gap-2 mb-6">
          <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        </div>

        <Tabs defaultValue={tab} onValueChange={setTab} className="border-b border-[var(--color-rule-2)]">
          <TabsList>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
            <TabsTrigger value="subscription">Subscription</TabsTrigger>
            <TabsTrigger value="danger">Danger zone</TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Profile */}
        <TabsContent value="profile" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Profile</CardTitle>
              <CardDescription>Update your name, email, and avatar.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar size="lg" name={user?.name ?? ''} src={user?.avatar} />
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  id="avatar-upload"
                  aria-hidden="true"
                />
                <label htmlFor="avatar-upload" className="flex items-center justify-center w-12 h-12 rounded-full border border-[var(--color-rule-2)] bg-[var(--color-paper-2)] text-[var(--color-ink-2)] hover:bg-[var(--color-paper-3)] transition-colors cursor-pointer" title="Change avatar">
                  <Mail className="h-5 w-5" />
                </label>
              </div>
              <form onSubmit={handleSubmitProfile(onProfileSubmit)} className="space-y-4">
                <Input
                  label="Full name"
                  placeholder="Your name"
                  error={profileErrors.name?.message}
                  {...registerProfile('name')}
                />
                <Input
                  label="Email address"
                  placeholder="you@example.com"
                  type="email"
                  error={profileErrors.email?.message}
                  {...registerProfile('email')}
                />
                <Button type="submit" isLoading={profileSubmitting} disabled={profileSubmitting}>
                  Save profile
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Change password</CardTitle>
              <CardDescription>Update your account password.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleSubmitPassword(onPasswordSubmit)} className="space-y-4">
                <PasswordInput
                  label="Current password"
                  placeholder="••••••••"
                  error={passwordErrors.currentPassword?.message}
                  {...registerPassword('currentPassword')}
                />
                <PasswordInput
                  label="New password"
                  placeholder="••••••••"
                  error={passwordErrors.newPassword?.message}
                  {...registerPassword('newPassword')}
                />
                <PasswordInput
                  label="Confirm new password"
                  placeholder="••••••••"
                  error={passwordErrors.confirmPassword?.message}
                  {...registerPassword('confirmPassword')}
                />
                <Button type="submit" isLoading={passwordSubmitting} disabled={passwordSubmitting}>
                  Change password
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications */}
        <TabsContent value="notifications" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Email notifications</CardTitle>
              <CardDescription>Choose which emails you receive.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {notificationKeys.map((item) => (
                <div key={item.key} className="flex items-center justify-between p-3 rounded-[var(--radius-card)] border border-[var(--color-rule-2)] bg-[var(--color-paper-2)]">
                  <div>
                    <div className="font-medium text-[var(--color-ink)]">{item.label}</div>
                    <div className="text-xs text-[var(--color-ink-2)]">{item.description}</div>
                  </div>
                  <Toggle
                    id={`notif-${item.key}`}
                    checked={notificationPrefs[item.key] ?? true}
                    onChange={() => handleNotificationToggle(item.key)}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Subscription */}
        <TabsContent value="subscription" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Subscription</CardTitle>
              <CardDescription>Your current plan and billing.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-[var(--color-ink)]">Current plan</div>
                  <div className="text-sm text-[var(--color-ink-2)]">Billing email: {user?.email ?? '—'}</div>
                </div>
                <Badge variant="outline" size="sm">{planLabel}</Badge>
              </div>
              <div className="pt-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-[var(--color-ink-2)]">Meetings this month</span>
                  <span className="text-sm text-[var(--color-ink)]">{subscription?.meetingCountThisMonth ?? 0} / {subscription?.monthlyLimit ?? '—'}</span>
                </div>
                <Progress value={subscription ? Math.min(((subscription.meetingCountThisMonth / subscription.monthlyLimit) * 100), 100) : 0} showLabel size="sm" />
              </div>
              <div className="text-sm text-[var(--color-ink-2)]">
                {meetingsRemaining <= 0 ? 'You have reached your monthly meeting limit.' : `${meetingsRemaining} meetings remaining this month.`}
              </div>
              <Button onClick={handleUpgrade}>
                <CreditCard className="mr-2 h-4 w-4" /> Upgrade to Team
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Danger zone */}
        <TabsContent value="danger" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Delete account</CardTitle>
              <CardDescription>Permanently delete your account and all of your data. This action cannot be undone.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="mr-2 h-4 w-4" /> Delete account
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </div>

      {/* Delete account dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="w-full max-w-md" onClose={() => setDeleteOpen(false)}>
          <DialogHeader>
            <DialogTitle>Delete account</DialogTitle>
            <DialogDescription>Enter your current password to permanently delete your account.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleDelete(); }} className="space-y-4 pt-6">
            <PasswordInput
              label="Current password"
              placeholder="••••••••"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
            />
            <DialogFooter>
              <Button variant="outline" onClick={() => { setDeleteOpen(false); setDeletePassword(''); }}>
                Cancel
              </Button>
              <Button variant="destructive" type="submit" isLoading={deleteSubmitting} disabled={deleteSubmitting || !deletePassword}>
                Delete account
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Settings;
