import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAppSelector } from '@/store/hooks';
import { authService } from '@/services';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useDispatch } from 'react-redux';
import { AppDispatch } from '@/store';
import { loginSuccess, logout as logoutAction } from '@/store/slices/authSlice';
import { updateProfileSchema, zodResolver, type SchemaOutput } from '@/lib/validation';
import { useChangePassword, useLogout } from '@/hooks/useAuth';
import { User, Mail, Briefcase, Building, Camera, ArrowLeft, Save, Trash2, Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

type ProfileFormData = SchemaOutput<typeof updateProfileSchema>;

const Profile: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const changePasswordMutation = useChangePassword();
  const logoutMutation = useLogout();
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [deletePassword, setDeletePassword] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const needsPasswordSetup = user?.hasPassword === false;
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<ProfileFormData>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: { name: '', email: '' },
  });

  useEffect(() => {
    reset({ name: user?.name || '', email: user?.email || '' });
  }, [user?.name, user?.email, reset]);

  const handleDeleteAccount = async () => {
    if (!deletePassword.trim()) {
      setDeleteError('Please enter your password to confirm.');
      return;
    }
    try {
      setIsDeleting(true);
      setDeleteError(null);
      await authService.deleteAccount(deletePassword);
      dispatch(logoutAction());
      navigate('/login');
    } catch (err: unknown) {
      const apiError = err as { message?: string };
      setDeleteError(apiError?.message || 'Failed to delete account. Please try again.');
      setShowDeleteConfirm(false);
      setIsDeleting(false);
    }
  };

  const handleChangePassword = async () => {
    setPasswordError(null);

    if (needsPasswordSetup) {
      if (!newPassword || !confirmPassword) {
        setPasswordError('Both password fields are required.');
        return;
      }
    } else {
      if (!currentPassword || !newPassword || !confirmPassword) {
        setPasswordError('All fields are required.');
        return;
      }
    }

    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    try {
      await changePasswordMutation.mutateAsync(
        needsPasswordSetup
          ? { newPassword }
          : { currentPassword, newPassword }
      );
      setProfileMessage('Password updated successfully. You will be logged out shortly.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        logoutMutation.mutate();
      }, 1500);
    } catch {
      setPasswordError(
        needsPasswordSetup
          ? 'Failed to set password. Please try again.'
          : 'Failed to change password. Please check your current password.'
      );
    }
  };

  const onSubmit = async (data: ProfileFormData) => {
    try {
      setProfileMessage(null);
      const response = await authService.updateProfile({
        name: data.name || user?.name || '',
        email: data.email || user?.email || '',
      });
      dispatch(loginSuccess({ user: response.user, token: response.token }));
      setProfileMessage('Profile updated successfully.');
    } catch (err: unknown) {
      const apiError = err as { response?: { data?: { message?: string } } };
      setProfileMessage(apiError?.response?.data?.message || 'Failed to save profile changes.');
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center gap-4">
          <button
            onClick={() => navigate('/dashboard')}
            className="p-2 rounded-lg hover:bg-muted transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-muted-foreground" />
          </button>
          <h1 className="font-medium text-lg">Profile</h1>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <Card className="p-6 mb-8">
          <div className="flex items-center gap-6">
            <div className="relative">
              <div
                className="w-20 h-20 rounded-xl flex items-center justify-center text-primary-foreground text-3xl font-bold bg-primary"
              >
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
              <button className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-card border border-border shadow-sm flex items-center justify-center hover:bg-muted transition-colors">
                <Camera className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
            <div>
              <h2 className="font-medium text-lg">{user?.name || 'User'}</h2>
              <p className="text-sm text-muted-foreground">{user?.email || ''}</p>
              <p className="text-xs text-muted-foreground mt-1 capitalize">{user?.subscriptionTier || 'Free'} plan</p>
            </div>
          </div>
        </Card>

        <Card className="p-6 mb-8">
          <div className="flex items-center gap-2 mb-6">
            <User className="w-5 h-5 text-muted-foreground" />
            <h2 className="font-medium text-base">Personal information</h2>
          </div>

          {profileMessage && (
            <div className={`mb-6 rounded-lg border px-4 py-3 text-sm ${
              profileMessage.includes('successfully')
                ? 'border-success/30 bg-success/10 text-success'
                : 'border-destructive/30 bg-destructive/10 text-destructive'
            }`}>
              {profileMessage}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div>
              <label htmlFor="profile-name" className="flex items-center gap-2 text-xs font-medium text-foreground mb-2">
                <User className="w-3.5 h-3.5 text-muted-foreground" />
                Full name
              </label>
              <Input
                type="text"
                id="profile-name"
                error={errors.name?.message}
                placeholder="John Smith"
                {...register('name')}
              />
            </div>

            <div>
              <label htmlFor="profile-email" className="flex items-center gap-2 text-xs font-medium text-foreground mb-2">
                <Mail className="w-3.5 h-3.5 text-muted-foreground" />
                Email address
              </label>
              <Input
                type="email"
                id="profile-email"
                error={errors.email?.message}
                placeholder="john@example.com"
                {...register('email')}
              />
            </div>

            <div>
              <label htmlFor="profile-company" className="flex items-center gap-2 text-xs font-medium text-foreground mb-2">
                <Building className="w-3.5 h-3.5 text-muted-foreground" />
                Company
              </label>
              <Input
                type="text"
                id="profile-company"
                placeholder="Acme Inc."
              />
              <p className="mt-2 text-xs text-muted-foreground">Company info persistence coming soon.</p>
            </div>

            <div>
              <label htmlFor="profile-job" className="flex items-center gap-2 text-xs font-medium text-foreground mb-2">
                <Briefcase className="w-3.5 h-3.5 text-muted-foreground" />
                Job title
              </label>
              <Input
                type="text"
                id="profile-job"
                placeholder="Product Manager"
              />
              <p className="mt-2 text-xs text-muted-foreground">Job title persistence coming soon.</p>
            </div>

            <div className="flex justify-end gap-3 pt-6 border-t border-border">
              <Button type="button" variant="outline" onClick={() => navigate('/dashboard')}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                <Save className="w-4 h-4 mr-2" />
                {isSubmitting ? 'Saving…' : 'Save changes'}
              </Button>
            </div>
          </form>
        </Card>

        <Card className="p-6 mb-8">
          <div className="flex items-center gap-2 mb-2">
            <Lock className="w-5 h-5 text-muted-foreground" />
            <h2 className="font-medium text-base">
              {needsPasswordSetup ? 'Set password' : 'Change password'}
            </h2>
          </div>
          <p className="text-sm text-muted-foreground mb-6">
            {needsPasswordSetup
              ? 'Your account was created with Google and has no password yet. Set one so you can also log in with email and password.'
              : 'Update your password to keep your account secure.'}
          </p>
          {needsPasswordSetup && (
            <div className="mb-6 rounded-lg border border-info/30 bg-info/10 px-4 py-3 text-sm text-info">
              Please set a password before continuing to use the app.
            </div>
          )}
          <div className="space-y-4">
            {!needsPasswordSetup && (
              <div>
                <label htmlFor="profile-current-password" className="block text-xs font-medium text-foreground mb-2">
                  Current password
                </label>
                <Input
                  id="profile-current-password"
                  type="password"
                  placeholder="Enter current password"
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    setPasswordError(null);
                  }}
                />
              </div>
            )}
            <div>
              <label htmlFor="profile-new-password" className="block text-xs font-medium text-foreground mb-2">
                {needsPasswordSetup ? 'Password' : 'New password'}
              </label>
              <Input
                id="profile-new-password"
                type="password"
                placeholder={needsPasswordSetup ? 'Create a password' : 'Enter new password'}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setPasswordError(null);
                }}
              />
            </div>
            <div>
              <label htmlFor="profile-confirm-password" className="block text-xs font-medium text-foreground mb-2">
                {needsPasswordSetup ? 'Repeat password' : 'Confirm new password'}
              </label>
              <Input
                id="profile-confirm-password"
                type="password"
                placeholder={needsPasswordSetup ? 'Repeat password' : 'Confirm new password'}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setPasswordError(null);
                }}
              />
            </div>
          </div>
          {passwordError && (
            <p className="text-sm text-destructive mt-3">{passwordError}</p>
          )}
          <div className="flex justify-end mt-6">
            <Button
              onClick={handleChangePassword}
              disabled={changePasswordMutation.isPending}
            >
              <Lock className="w-4 h-4 mr-2" />
              {changePasswordMutation.isPending
                ? (needsPasswordSetup ? 'Setting…' : 'Updating…')
                : (needsPasswordSetup ? 'Set password' : 'Update password')}
            </Button>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2 mb-2">
            <Trash2 className="w-5 h-5 text-destructive" />
            <h2 className="font-medium text-base">Danger zone</h2>
          </div>
          <p className="text-sm text-muted-foreground mb-6">
            Permanently delete your account and all associated data — meetings,
            summaries, transcripts, tasks, notifications, team memberships and
            chat messages. This action cannot be undone.
          </p>
          {user?.accountType === 'corporate' ? (
            <p className="text-sm text-warning bg-warning/10 border border-warning/20 rounded-lg px-4 py-3">
              Your account is managed by your organization. Please contact your
              organization admin to have your account removed.
            </p>
          ) : (
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-end">
              <div className="w-full sm:max-w-xs">
                <label htmlFor="profile-delete-password" className="block text-xs font-medium text-foreground mb-2">
                  Enter your password to confirm
                </label>
                <Input
                  id="profile-delete-password"
                  type="password"
                  placeholder="Current password"
                  value={deletePassword}
                  onChange={(e) => {
                    setDeletePassword(e.target.value);
                    setDeleteError(null);
                  }}
                />
              </div>
              <Button
                variant="destructive"
                disabled={isDeleting}
                onClick={() => {
                  setDeleteError(null);
                  setShowDeleteConfirm(true);
                }}
              >
                {isDeleting ? 'Deleting…' : 'Delete account'}
              </Button>
            </div>
          )}
          {deleteError && (
            <p className="text-sm text-destructive mt-2">{deleteError}</p>
          )}
        </Card>

        <ConfirmDialog
          isOpen={showDeleteConfirm}
          onOpenChange={(open) => setShowDeleteConfirm(open)}
          title="Delete your account?"
          description="This will permanently delete your account and all of your meetings, summaries, transcripts, tasks, notifications and team data. This action cannot be undone."
          confirmText="Yes, delete my account"
          cancelText="Cancel"
          variant="destructive"
          onConfirm={handleDeleteAccount}
          onCancel={() => {
            setShowDeleteConfirm(false);
            setDeleteError(null);
          }}
        />
      </div>
    </div>
  );
};

export default Profile;
