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

const GRAD = '#5B3FD6';
const GRAD2 = '#8B5CF6';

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
      {/* Top bar */}
      <div className="border-b border-border bg-card/80 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center gap-4">
          <button
            onClick={() => navigate('/dashboard')}
            className="p-2 rounded-lg hover:bg-muted transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-muted-foreground" />
          </button>
          <h1 className="text-xl font-bold text-foreground">Profile</h1>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-6 py-8">
        {/* Avatar section */}
        <Card className="p-6 mb-6">
          <div className="flex items-center gap-6">
            <div className="relative">
              <div
                className="w-20 h-20 rounded-lg flex items-center justify-center text-white text-3xl font-bold"
                style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}
              >
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
              <button className="absolute -bottom-1 -right-1 w-8 h-8 rounded-lg bg-card border border-border flex items-center justify-center hover:bg-muted transition-colors">
                <Camera className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
            <div>
              <h2 className="text-xl font-bold text-foreground">{user?.name || 'User'}</h2>
              <p className="text-sm text-muted-foreground">{user?.email || ''}</p>
              <p className="text-xs text-muted-foreground mt-1 capitalize">{user?.subscriptionTier || 'Free'} Plan</p>
            </div>
          </div>
        </Card>

        {/* Personal information */}
        <Card className="p-6 mb-6">
          <div className="flex items-center gap-2 mb-6">
            <User className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold text-foreground">Personal Information</h2>
          </div>

          {profileMessage && (
            <div className={`mb-5 rounded-lg px-4 py-3 text-sm ${
              profileMessage.includes('successfully')
                ? 'border border-success/20 bg-success/10 text-success-foreground'
                : 'border border-destructive/20 bg-destructive/10 text-destructive'
            }`}>
              {profileMessage}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label htmlFor="profile-name" className="flex items-center gap-2 text-[11px] font-bold text-foreground uppercase tracking-widest mb-2">
                <User className="w-3.5 h-3.5 text-muted-foreground" />
                Full Name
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
              <label htmlFor="profile-email" className="flex items-center gap-2 text-[11px] font-bold text-foreground uppercase tracking-widest mb-2">
                <Mail className="w-3.5 h-3.5 text-muted-foreground" />
                Email Address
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
              <label htmlFor="profile-company" className="flex items-center gap-2 text-[11px] font-bold text-foreground uppercase tracking-widest mb-2">
                <Building className="w-3.5 h-3.5 text-muted-foreground" />
                Company
              </label>
              <Input
                type="text"
                id="profile-company"
                placeholder="Acme Inc."
              />
              <p className="mt-1.5 text-xs text-muted-foreground">Company info persistence coming soon</p>
            </div>

            <div>
              <label htmlFor="profile-job" className="flex items-center gap-2 text-[11px] font-bold text-foreground uppercase tracking-widest mb-2">
                <Briefcase className="w-3.5 h-3.5 text-muted-foreground" />
                Job Title
              </label>
              <Input
                type="text"
                id="profile-job"
                placeholder="Product Manager"
              />
              <p className="mt-1.5 text-xs text-muted-foreground">Job title persistence coming soon</p>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="outline" onClick={() => navigate('/dashboard')}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                <Save className="w-4 h-4 mr-2" />
                {isSubmitting ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </Card>

        {/* Password Section */}
        <Card className="p-6 mb-6">
          <div className="flex items-center gap-2 mb-2">
            <Lock className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold text-foreground">
              {needsPasswordSetup ? 'Set Password' : 'Change Password'}
            </h2>
          </div>
          <p className="text-sm text-muted-foreground mb-5">
            {needsPasswordSetup
              ? 'Your account was created with Google and has no password yet. Set one so you can also log in with email and password.'
              : 'Update your password to keep your account secure.'}
          </p>
          {needsPasswordSetup && (
            <div className="mb-4 rounded-lg px-4 py-3 text-sm border border-primary/20 bg-primary/5 text-primary">
              Please set a password before continuing to use the app.
            </div>
          )}
          <div className="space-y-4">
            {!needsPasswordSetup && (
              <div>
                <label htmlFor="profile-current-password" className="block text-[11px] font-bold text-foreground uppercase tracking-widest mb-2">
                  Current Password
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
              <label htmlFor="profile-new-password" className="block text-[11px] font-bold text-foreground uppercase tracking-widest mb-2">
                {needsPasswordSetup ? 'Password' : 'New Password'}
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
              <label htmlFor="profile-confirm-password" className="block text-[11px] font-bold text-foreground uppercase tracking-widest mb-2">
                {needsPasswordSetup ? 'Repeat Password' : 'Confirm New Password'}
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
                ? (needsPasswordSetup ? 'Setting...' : 'Updating...')
                : (needsPasswordSetup ? 'Set Password' : 'Update Password')}
            </Button>
          </div>
        </Card>

        {/* Danger Zone */}
        <Card className="p-6 border border-destructive/20">
          <div className="flex items-center gap-2 mb-2">
            <Trash2 className="w-5 h-5 text-destructive" />
            <h2 className="text-lg font-bold text-foreground">Danger Zone</h2>
          </div>
          <p className="text-sm text-muted-foreground mb-5">
            Permanently delete your account and all associated data — meetings,
            summaries, transcripts, tasks, notifications, team memberships and
            chat messages. This action cannot be undone.
          </p>
          {user?.accountType === 'corporate' ? (
            <p className="text-sm text-warning-foreground bg-warning/10 border border-warning/20 rounded-lg px-4 py-3">
              Your account is managed by your organization. Please contact your
              organization admin to have your account removed.
            </p>
          ) : (
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-end">
              <div className="w-full sm:max-w-xs">
                <label htmlFor="profile-delete-password" className="block text-[11px] font-bold text-foreground uppercase tracking-widest mb-2">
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
                {isDeleting ? 'Deleting...' : 'Delete Account'}
              </Button>
            </div>
          )}
          {deleteError && (
            <p className="text-sm text-destructive mt-2">{deleteError}</p>
          )}
        </Card>
      </div>

      {/* Delete Account Confirmation */}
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
  );
};

export default Profile;
