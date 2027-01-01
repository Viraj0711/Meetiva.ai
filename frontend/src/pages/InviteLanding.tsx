import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { inviteService, type InviteDetails } from '@/services/invite.service';
import { authService } from '@/services';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { loginSuccess } from '@/store/slices/authSlice';
import { Building2, Users, UserCheck, ArrowRight, CheckCircle, AlertCircle } from 'lucide-react';

const InviteLanding: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);

  const [invite, setInvite] = useState<InviteDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<'details' | 'register' | 'success'>('details');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) {
      setError('Invalid invite link');
      setLoading(false);
      return;
    }

    inviteService.getInviteDetails(token)
      .then((data) => {
        setInvite(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || 'Invalid or expired invite link');
        setLoading(false);
      });
  }, [token]);

  const handleAcceptInvite = async () => {
    if (!token) return;
    setSubmitting(true);
    setFormError(null);

    try {
      await inviteService.acceptInvite(token);
      setStep('success');
    } catch (err: any) {
      setFormError(err.message || 'Failed to accept invite');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterAndAccept = async () => {
    if (!token) return;
    setSubmitting(true);
    setFormError(null);

    if (password !== confirmPassword) {
      setFormError('Passwords do not match');
      setSubmitting(false);
      return;
    }

    if (password.length < 8) {
      setFormError('Password must be at least 8 characters');
      setSubmitting(false);
      return;
    }

    try {
      await inviteService.registerWithInvite(token, {
        name,
        password,
        email: invite?.email || email,
      });

      const loginResult = await authService.login({
        email: invite?.email || email,
        password,
      });

      dispatch(loginSuccess(loginResult));
      setStep('success');
    } catch (err: any) {
      setFormError(err.message || 'Failed to create account');
    } finally {
      setSubmitting(false);
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'manager': return <Users size={24} className="text-muted-foreground" />;
      case 'team_leader': return <UserCheck size={24} className="text-muted-foreground" />;
      case 'member': return <UserCheck size={24} className="text-muted-foreground" />;
      default: return <Building2 size={24} className="text-muted-foreground" />;
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'manager': return 'Manager';
      case 'team_leader': return 'Team Leader';
      case 'member': return 'Team Member';
      default: return role;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-border border-t-primary rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-muted-foreground">Loading invite details…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="max-w-md w-full mx-4 text-center">
          <div className="w-10 h-10 rounded-lg bg-destructive/10 flex items-center justify-center text-destructive mx-auto mb-4">
            <AlertCircle size={20} />
          </div>
          <h1 className="font-medium text-base mb-2">Invite error</h1>
          <p className="text-xs text-muted-foreground mb-6">{error}</p>
          <Button onClick={() => navigate('/')} variant="outline">
            Go to homepage
          </Button>
        </div>
      </div>
    );
  }

  if (step === 'success') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="max-w-md w-full mx-4 text-center">
          <div className="w-10 h-10 rounded-lg bg-success flex items-center justify-center text-success-foreground mx-auto mb-4">
            <CheckCircle size={20} />
          </div>
          <h1 className="font-medium text-base mb-2">Welcome to the team!</h1>
          <p className="text-xs text-muted-foreground mb-6">
            You've joined <strong>{invite?.organization?.name}</strong> as a <strong>{getRoleLabel(invite?.role || '')}</strong>.
          </p>
          <Button onClick={() => navigate('/dashboard')} className="w-full">
            Go to dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="max-w-md w-full mx-4">
        <div className="text-center mb-8">
          <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-primary-foreground text-sm font-medium mx-auto mb-4">
            M
          </div>
          <h1 className="font-medium text-base">You're invited!</h1>
        </div>

        <div className="p-6 rounded-xl border border-border bg-card">
          <div className="text-center mb-6">
            <div className="w-10 h-10 rounded-lg bg-muted/50 flex items-center justify-center text-muted-foreground mx-auto mb-3">
              {getRoleIcon(invite?.role || '')}
            </div>
            <h2 className="font-medium text-sm">{invite?.organization?.name}</h2>
            <p className="text-xs text-muted-foreground mt-1">
              {invite?.inviter?.name || 'Someone'} invited you to join as{' '}
              <strong>{getRoleLabel(invite?.role || '')}</strong>
            </p>
            {invite?.project && (
              <p className="text-[10px] text-muted-foreground mt-2">
                Project: {invite.project.name}
                {invite.team && ` • Team: ${invite.team.name}`}
              </p>
            )}
          </div>

          {isAuthenticated ? (
            <div>
              <p className="text-xs text-muted-foreground mb-4 text-center">
                You're logged in. Click below to accept this invite.
              </p>
              {formError && (
                <div className="mb-4 p-3 rounded-lg border border-destructive/30 bg-destructive/10 text-xs text-destructive">
                  {formError}
                </div>
              )}
              <Button
                onClick={handleAcceptInvite}
                disabled={submitting}
                className="w-full"
              >
                {submitting ? 'Accepting…' : 'Accept invite'}
                <ArrowRight size={16} className="ml-2" />
              </Button>
            </div>
          ) : (
            <div>
              <p className="text-xs text-muted-foreground mb-4 text-center">
                Create an account to accept this invite.
              </p>

              <form onSubmit={(e) => { e.preventDefault(); handleRegisterAndAccept(); }} className="space-y-4">
                {!invite?.email && (
                <div className="mb-3">
                  <label htmlFor="invite-email" className="block text-xs font-medium text-foreground mb-2">Email</label>
                  <Input
                    id="invite-email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                )}

                <div className="mb-3">
                  <label htmlFor="invite-name" className="block text-xs font-medium text-foreground mb-2">Full name</label>
                  <Input
                    id="invite-name"
                    placeholder="Your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="invite-password" className="block text-xs font-medium text-foreground mb-2">Password</label>
                  <PasswordInput
                    id="invite-password"
                    placeholder="Create password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                </div>

                <div className="mb-4">
                  <label htmlFor="invite-confirm-password" className="block text-xs font-medium text-foreground mb-2">Confirm password</label>
                  <PasswordInput
                    id="invite-confirm-password"
                    placeholder="Repeat password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                </div>

                {formError && (
                  <div className="mb-4 p-3 rounded-lg border border-destructive/30 bg-destructive/10 text-xs text-destructive">
                    {formError}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full"
                >
                  {submitting ? 'Creating account…' : 'Create account & join'}
                  <ArrowRight size={16} className="ml-2" />
                </Button>
                </form>

                <p className="mt-4 text-center text-xs text-muted-foreground">
                  Already have an account?{' '}
                  <button
                    onClick={() => navigate('/login')}
                    className="font-medium text-primary hover:underline"
                  >
                    Sign in
                  </button>
                </p>
              </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default InviteLanding;
