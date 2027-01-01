import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronRight, ArrowRight, ShieldCheck, Mail, CheckCircle } from 'lucide-react';
import { useVerifyOtp, useResendOtp } from '@/hooks/useAuth';
import { Input } from '@/components/ui/Input';
import { toast } from 'sonner';
import { useAppSelector } from '@/store/hooks';

const GRAD = '#5B3FD6';
const GRAD2 = '#8B5CF6';

const VerifyEmail: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const email = searchParams.get('email') || '';

  const verifyOtp = useVerifyOtp();
  const resendOtp = useResendOtp();

  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [verified, setVerified] = useState(false);

  const user = useAppSelector((state) => state.auth.user);

  useEffect(() => {
    if (user?.isVerified) {
      navigate('/dashboard', { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleVerify = async () => {
    if (!email || otp.length !== 6) return;
    try {
      await verifyOtp.mutateAsync({ email, otp });
      setVerified(true);
    } catch (err) {
      const e = err as { message?: string };
      toast.error(e?.message || 'Invalid or expired code.');
    }
  };

  const handleResend = useCallback(async () => {
    if (!email || cooldown > 0) return;
    try {
      await resendOtp.mutateAsync(email);
      setCooldown(60);
      toast.success('New code sent. Check your inbox.');
    } catch (err) {
      const e = err as { message?: string };
      if (e?.message?.includes('wait')) {
        toast.error(e.message);
      } else {
        toast.error(e?.message || 'Failed to resend code.');
      }
    }
  }, [email, cooldown, resendOtp]);

  if (verified) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden px-4 py-12 bg-background">
        <div className="relative w-full max-w-[440px] bg-card rounded-lg border border-border p-6 text-center">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-lg" style={{ background: 'var(--success-muted)' }}>
            <CheckCircle className="h-6 w-6 text-success" />
          </div>
          <h1 className="text-[26px] font-bold text-foreground tracking-tight mb-2">Email verified!</h1>
          <p className="text-sm text-muted-foreground mb-7">Your account is now active. You can access all features.</p>
          <button onClick={() => navigate('/dashboard')}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-lg text-sm font-bold text-white transition-all hover:opacity-90 hover:scale-[1.01] active:scale-[0.98]"
            style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}>
            Go to dashboard <ArrowRight size={15} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden px-4 py-12 bg-background">
      <div className="relative w-full max-w-[440px] mb-8">
        <button onClick={() => navigate('/login')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold mb-5 transition-colors"
          style={{ color: 'var(--muted-foreground)' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--primary)'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--muted-foreground)'; }}>
          <ChevronRight size={13} className="rotate-180" /> Back to sign in
        </button>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-lg" style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}>M</div>
          <span className="font-bold text-foreground text-xl tracking-tight">Meetiva</span>
        </div>
      </div>

      <div className="relative w-full max-w-[440px] bg-card rounded-lg border border-border p-6">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 grid h-10 w-10 place-items-center rounded-lg" style={{ background: `var(--primary)` }}>
            <ShieldCheck className="h-6 w-6 text-primary-foreground" />
          </div>
          <h1 className="text-[26px] font-bold text-foreground tracking-tight mb-1">Verify your email</h1>
          <p className="text-sm text-muted-foreground">
            We sent a 6-digit code to<br />
            <span className="font-semibold text-foreground">{email || 'your email'}</span>
          </p>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); handleVerify(); }} className="space-y-5">
          <div>
            <label htmlFor="verify-code" className="block text-[11px] font-bold text-foreground uppercase tracking-widest mb-2">Verification code</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="verify-code"
                placeholder="000000"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="text-center text-lg tracking-[0.3em] font-mono pl-11"
                maxLength={6}
              />
            </div>
          </div>

          <button type="submit" disabled={otp.length !== 6 || verifyOtp.isPending}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-lg text-sm font-bold text-white transition-all hover:opacity-90 hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}>
            {verifyOtp.isPending ? 'Verifying...' : 'Verify email'} <ArrowRight size={15} />
          </button>

          <div className="text-center">
            <button onClick={handleResend} disabled={cooldown > 0 || resendOtp.isPending}
              className="text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ color: cooldown > 0 ? 'var(--muted-foreground)' : 'var(--primary)' }}>
              {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
            </button>
          </div>
        </form>

        <p className="mt-7 text-center text-sm text-muted-foreground">
          Wrong email?{' '}
          <button onClick={() => navigate('/register')} className="font-bold hover:underline" style={{ color: 'var(--primary)' }}>
            Create a new account
          </button>
        </p>
      </div>
    </div>
  );
};

export default VerifyEmail;
