import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronRight, ArrowRight } from 'lucide-react';
import { useLogin } from '@/hooks/useAuth';
import { authService } from '@/services';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { acceptInvitation } from '@/services/teams.service';
import { toast } from 'sonner';

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const pendingInvitationId = searchParams.get('invitation');
  const loginMutation = useLogin();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('googleLogin') === 'error') {
      const reason = params.get('reason') || '';
      const messages: Record<string, string> = {
        invalid_state: 'Google sign-in could not be verified. Please try again.',
        missing_code: 'Google sign-in could not be completed. Please try again.',
        verification_failed: 'Google could not verify your identity. Please try again.',
        denied: 'Google sign-in was cancelled.',
        unverified_email: 'Your Google account must have a verified email address.',
        inactive: 'This account is inactive. Please contact support.',
        server_error: 'Something went wrong during sign-in. Please try again.',
      };
      toast.error(messages[reason] || 'Google sign-in failed. Please try again.');
      window.history.replaceState({}, '', '/login');
    }
  }, []);

  const handleSubmit = async () => {
    try {
      const result = await loginMutation.mutateAsync({ email, password: pw });
      if (result.user && !result.user.isVerified) {
        navigate(`/verify-email?email=${encodeURIComponent(result.user.email)}`);
        return;
      }

      if (pendingInvitationId) {
        try {
          await acceptInvitation(pendingInvitationId);
          toast.success('You joined the team.');
        } catch {
          // Already accepted or invalid
        }
        window.history.replaceState({}, '', window.location.pathname);
      }

      navigate('/dashboard');
    } catch (err) {
      const e = err as { message?: string };
      setError(e?.message || 'Invalid email or password.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 bg-background">
      <div className="relative w-full max-w-[400px] mb-8">
        <button onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
          <ChevronRight size={13} className="rotate-180" /> Back
        </button>
        <div className="flex items-center gap-3 mt-4">
          <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-medium text-sm">M</div>
          <span className="font-medium text-foreground text-lg">Meetiva</span>
        </div>
      </div>

      <div className="w-full max-w-[400px] bg-card rounded-xl border border-border p-8">
        <h1 className="text-xl font-medium text-foreground mb-1">Sign in</h1>
        <p className="text-sm text-muted-foreground mb-6">Enter your credentials to continue.</p>

        <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4">
          <Input id="login-email" label="Email" type="email" value={email} error={error} onChange={(e) => { setError(undefined); setEmail(e.target.value); }} />

          <div className="flex items-center justify-between mb-1">
            <label htmlFor="login-password" className="block text-xs font-medium text-foreground">Password</label>
            <button type="button" onClick={() => navigate('/reset-password')}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors">
              Forgot password?
            </button>
          </div>
          <PasswordInput id="login-password" placeholder="Enter your password" value={pw} onChange={(e) => { setError(undefined); setPw(e.target.value); }} autoComplete="current-password" />

          <button type="submit" disabled={loginMutation.isPending}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium text-primary-foreground bg-primary hover:bg-primary-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
            {loginMutation.isPending ? 'Signing in...' : 'Sign in'} <ArrowRight size={14} />
          </button>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-border" />
            <span className="text-xs text-muted-foreground">or</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          <button
            type="button"
            onClick={authService.googleLoginRedirect}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium border border-border bg-card text-foreground hover:bg-muted transition-colors">
            <span className="rounded-full flex items-center justify-center text-[10px] font-medium text-white flex-shrink-0 bg-[#4285F4] w-5 h-5">G</span>
            Continue with Google
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          No account?{' '}
          <button onClick={() => navigate('/register')} className="font-medium text-primary hover:underline">
            Create one free
          </button>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;