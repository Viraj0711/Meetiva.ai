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

const DOT_GRID: React.CSSProperties = {
  backgroundImage: 'radial-gradient(circle, rgba(91,63,214,0.08) 1.5px, transparent 1.5px)',
  backgroundSize: '26px 26px',
};

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // An invitation email for a registered user links here. After login we
  // auto-accept the invitation so they join the team without extra steps.
  const pendingInvitationId = searchParams.get('invitation');
  const loginMutation = useLogin();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);

  // Show an error toast when the Google OAuth callback bounces back here
  // with a failure reason (e.g. ?googleLogin=error&reason=unverified_email).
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
      // Remove the error params so a refresh doesn't re-show the toast.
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

      // Auto-accept a pending team invitation after a successful login.
      if (pendingInvitationId) {
        try {
          await acceptInvitation(pendingInvitationId);
          toast.success('You joined the team.');
        } catch {
          // Already accepted or invalid — surface nothing fatal.
        }
        // Clean the param so a refresh doesn't re-attempt acceptance.
        window.history.replaceState({}, '', window.location.pathname);
      }

      navigate('/dashboard');
    } catch (err) {
      const e = err as { message?: string };
      setError(e?.message || 'Invalid email or password.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden px-4"
      style={{ background: '#FCFBFF' }}>
      <div className="absolute inset-0 pointer-events-none" style={DOT_GRID} />
      <div className="absolute -top-32 left-1/4 w-[600px] h-[600px] rounded-full pointer-events-none"
        style={{ background: `radial-gradient(circle, ${GRAD}0C 0%, transparent 60%)`, filter: 'blur(60px)' }} />
      <div className="absolute -bottom-32 right-1/4 w-[500px] h-[500px] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(244,114,182,0.07) 0%, transparent 60%)', filter: 'blur(60px)' }} />

      <div className="relative w-full max-w-[420px] mb-8">
        <button onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold mb-5 transition-colors"
          style={{ color: '#64607A' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = GRAD; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#64607A'; }}>
          <ChevronRight size={13} className="rotate-180" /> Back to home
        </button>
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-bold text-lg" style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}>M</div>
          <span className="font-bold text-[#1D1B22] text-xl tracking-tight">Meetiva</span>
        </div>
      </div>

      <div className="relative w-full max-w-[420px] bg-white rounded-[24px] px-8 py-8"
        style={{ border: '1px solid rgba(91,63,214,0.12)', boxShadow: '0 4px 6px rgba(0,0,0,0.03), 0 16px 48px rgba(91,63,214,0.10), inset 0 1px 0 rgba(255,255,255,1)' }}>
        <h1 className="text-[26px] font-bold text-[#1D1B22] tracking-tight mb-1">Welcome back</h1>
        <p className="text-sm text-[#64607A] mb-7">Sign in to your AI meeting workspace.</p>

        <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-5">
          <Input id="login-email" label="Email" type="email" value={email} error={error} onChange={(e) => { setError(undefined); setEmail(e.target.value); }} />

          <div className="flex items-center justify-between mb-2">
            <label htmlFor="login-password" className="block text-[11px] font-bold text-[#1D1B22] uppercase tracking-widest">Password</label>
            <button type="button" onClick={() => navigate('/reset-password')}
              className="text-[11px] font-semibold hover:underline transition-all" style={{ color: GRAD }}>
              Forgot password?
            </button>
          </div>
          <PasswordInput id="login-password" placeholder="Enter your password" value={pw} onChange={(e) => { setError(undefined); setPw(e.target.value); }} autoComplete="current-password" />

          <button type="submit" disabled={loginMutation.isPending}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-sm font-bold text-white transition-all hover:opacity-90 hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})`, boxShadow: `0 8px 28px rgba(91,63,214,0.38)` }}>
            {loginMutation.isPending ? 'Signing in...' : 'Sign in'} <ArrowRight size={15} />
          </button>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-[#E4E0F5]" />
            <span className="text-[11px] text-[#64607A]">or</span>
            <div className="flex-1 h-px bg-[#E4E0F5]" />
          </div>

          <button
            type="button"
            onClick={authService.googleLoginRedirect}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold border transition-all bg-white text-[#1D1B22]"
            style={{ borderColor: 'rgba(91,63,214,0.14)' }}
            onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'rgba(91,63,214,0.28)'; el.style.background = '#EDE9FF'; }}
            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'rgba(91,63,214,0.14)'; el.style.background = 'white'; }}>
            <span className="rounded-full flex items-center justify-center text-[8px] font-black text-white flex-shrink-0" style={{ background: '#4285F4', width: 18, height: 18 }}>G</span>
            Continue with Google
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-[#64607A]">
          No account?{' '}
          <button onClick={() => navigate('/register')} className="font-bold hover:underline" style={{ color: GRAD }}>
            Create one free
          </button>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
