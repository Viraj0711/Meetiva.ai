import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useVerifyOtp, useResendOtp } from '@/hooks/useAuth';
import { toast } from 'sonner';
import CodeSlots from '@/components/CodeSlots';

const VerifyEmailPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const email = searchParams.get('email') || '';
  const verifyMutation = useVerifyOtp();
  const resendMutation = useResendOtp();
  const [cooldown, setCooldown] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (cooldown > 0) {
      timerRef.current = setInterval(() => {
        setCooldown((c) => {
          if (c <= 1) {
            clearInterval(timerRef.current!);
            return 0;
          }
          return c - 1;
        });
      }, 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [cooldown]);

  const handleVerify = async (otp: string) => {
    try {
      await verifyMutation.mutateAsync({ email, otp });
      toast.success('Email verified. You can now sign in.');
      navigate('/login');
    } catch (err) {
      const e = err as { message?: string };
      toast.error(e?.message || 'Invalid code. Please try again.');
    }
  };

  const handleResend = async () => {
    try {
      await resendMutation.mutateAsync(email);
      toast.success('Code sent.');
      setCooldown(60);
    } catch (err) {
      const e = err as { message?: string };
      toast.error(e?.message || 'Failed to resend code.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 bg-background">
      <div className="w-full max-w-[400px]">
        <div className="flex items-center gap-2 mb-8">
          <a href="/login" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
            ← Back to sign in
          </a>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center text-primary-foreground text-sm font-medium">M</div>
            <span className="font-medium text-foreground text-lg">Meetiva</span>
          </div>
        </div>

        <div className="bg-card rounded-xl border border-border p-8">
          <h1 className="font-medium text-lg mb-2">Verify your email</h1>
          <p className="text-sm text-muted-foreground mb-8">
            Enter the 6-digit code sent to <span className="text-foreground font-medium">{email}</span>
          </p>

          <CodeSlots
            length={6}
            onComplete={handleVerify}
            status={verifyMutation.isError ? 'error' : 'idle'}
          />

          {verifyMutation.isError && (
            <p className="text-xs text-destructive mt-4 text-center">That code didn't work. Try again.</p>
          )}

          <div className="mt-8 text-center">
            <button
              onClick={handleResend}
              disabled={cooldown > 0 || resendMutation.isPending}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
              {resendMutation.isPending ? 'Sending…' : cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VerifyEmailPage;
