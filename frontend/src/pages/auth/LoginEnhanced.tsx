import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronRight, ArrowRight } from 'lucide-react';
import { useLogin } from '@/hooks/useAuth';
import { authService } from '@/services';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { acceptInvitation } from '@/services/teams.service';
import { toast } from 'sonner';

const GRAD = '#5B3FD6';
const GRAD2 = '#8B5CF6';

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
          // Already accepted or invalid — surface nothing fatal.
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
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden px-4 bg-background">
      <div className="relative w-full max-w-[420px] mb-8">
        <button onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold mb-5 transition-colors"
          style={{ color: 'var(--muted-foreground)' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--primary)'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--muted-foreground)'; }}>
          <ChevronRight size={13} className="rotate-180" /> Back to home
        </button>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-lg flex items-center justify-center text-white font-bold text-lg" style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}>M</div>
          <span className="font-bold text-foreground text-xl tracking-tight">Meetiva</span>
        </div>
      </div>

      <div className="relative w-full max-w-[420px] bg-card rounded-lg border border-border p-6">
        <h1 className="text-[26px] font-bold text-foreground tracking-tight mb-1">Welcome back</h1>
        <p className="text-sm text-muted-foreground mb-7">Sign in to your AI meeting workspace.</p>

        <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-5">
          <Input id="login-email" label="Email" type="email" value={email} error={error} onChange={(e) => { setError(undefined); setEmail(e.target.value); }} />

          <div className="flex items-center justify-between mb-2">
            <label htmlFor="login-password" className="block text-[11px] font-bold text-foreground uppercase tracking-widest">Password</label>
            <button type="button" onClick={() => navigate('/reset-password')}
              className="text-[11px] font-semibold hover:underline transition-all" style={{ color: 'var(--primary)' }}>
              Forgot password?
            </button>
          </div>
          <PasswordInput id="login-password" placeholder="Enter your password" value={pw} onChange={(e) => { setError(undefined); setPw(e.target.value); }} autoComplete="current-password" />

          <button type="submit" disabled={loginMutation.isPending}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-lg text-sm font-bold text-white transition-all hover:opacity-90 hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}>
            {loginMutation.isPending ? 'Signing in...' : 'Sign in'} <ArrowRight size={15} />
          </button>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-border" />
            <span className="text-[11px] text-muted-foreground">or</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          <button
            type="button"
            onClick={authService.googleLoginRedirect}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold border border-border bg-card transition-all"
            style={{ borderColor: 'var(--border)' }}
            onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'var(--primary)'; el.style.background = 'var(--muted)'; }}
            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'var(--border)'; el.style.background = 'var(--card)'; }}>
            <span className="rounded-full flex items-center justify-center text-[8px] font-black text-white flex-shrink-0" style={{ background: '#4285F4', width: 18, height: 18 }}>G</span>
            Continue with Google
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-muted-foreground">
          No account?{' '}
          <button onClick={() => navigate('/register')} className="font-bold hover:underline" style={{ color: 'var(--primary)' }}>
            Create one free
          </button>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
