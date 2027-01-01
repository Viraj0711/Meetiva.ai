import React, { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { ChevronRight, ArrowRight, Check, Lock, Mail } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { useRequestPasswordReset, useResetPassword } from '@/hooks/useAuth';
import {
  passwordResetSchema,
  passwordResetConfirmSchema,
  zodResolver,
  type SchemaOutput,
} from '@/lib/validation';

type RequestFormData = SchemaOutput<typeof passwordResetSchema>;

const resetFormSchema = passwordResetConfirmSchema.extend({
  confirmPassword: passwordResetConfirmSchema.shape.password,
}).refine(data => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

type ResetFormData = SchemaOutput<typeof resetFormSchema>;

const GRAD = '#5B3FD6';
const GRAD2 = '#8B5CF6';

const ResetPassword: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');

  const [step, setStep] = useState<'request' | 'reset' | 'done'>(
    token ? 'reset' : 'request'
  );
  const [serverError, setServerError] = useState('');
  const requestPasswordReset = useRequestPasswordReset();
  const resetPassword = useResetPassword();

  const requestForm = useForm<RequestFormData>({
    resolver: zodResolver(passwordResetSchema),
    defaultValues: { email: '' },
  });

  const handleRequestSubmit = async (data: RequestFormData) => {
    setServerError('');
    try {
      await requestPasswordReset.mutateAsync(data.email);
      setStep('done');
    } catch (error: unknown) {
      const err = error as { message?: string };
      setServerError(err?.message || 'Something went wrong. Please try again.');
    }
  };

  const resetForm = useForm<ResetFormData>({
    resolver: zodResolver(resetFormSchema),
    defaultValues: { token: token || '', password: '', confirmPassword: '' },
  });

  const handleResetSubmit = async (data: ResetFormData) => {
    setServerError('');
    try {
      await resetPassword.mutateAsync({ token: data.token, password: data.password });
      setStep('done');
    } catch (error: unknown) {
      const err = error as { message?: string };
      setServerError(err?.message || 'Failed to reset password. The link may have expired.');
    }
  };

  if (step === 'done') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden px-4 py-12 bg-background">
        <div className="relative w-full max-w-[420px] bg-card rounded-lg border border-border p-6 text-center">
          <div className="w-12 h-12 rounded-lg mx-auto mb-4 flex items-center justify-center" style={{ background: 'var(--success-muted)' }}>
            <Check className="w-6 h-6 text-success" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-3">
            {token ? 'Password updated' : 'Check your inbox'}
          </h1>
          <p className="text-sm text-muted-foreground mb-6">
            {token
              ? 'Your password has been updated successfully. You can now sign in with your new password.'
              : "If an account with that email exists, we've sent a password reset link. Please check your inbox and spam folder."}
          </p>
          <button onClick={() => navigate('/login')}
            className="w-full py-3 rounded-lg text-sm font-bold text-white transition-all hover:opacity-90"
            style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}>
            Back to sign in
          </button>
        </div>
      </div>
    );
  }

  if (step === 'request') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden px-4 py-12 bg-background">
        <div className="relative w-full max-w-[420px] mb-8">
          <button onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold mb-5 transition-colors"
            style={{ color: 'var(--muted-foreground)' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--primary)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--muted-foreground)'; }}>
            <ChevronRight size={13} className="rotate-180" /> Back to home
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-lg" style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}>M</div>
            <span className="font-bold text-foreground text-xl tracking-tight">Meetiva</span>
          </div>
        </div>

        <div className="relative w-full max-w-[420px] bg-card rounded-lg border border-border p-6">
          <h1 className="text-[26px] font-bold text-foreground tracking-tight mb-1">Reset password</h1>
          <p className="text-sm text-muted-foreground mb-7">Enter the email you used to sign up.</p>

          {serverError && (
            <div className="mb-5 rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {serverError}
            </div>
          )}

          <form onSubmit={requestForm.handleSubmit(handleRequestSubmit)} className="space-y-5">
            <div>
              <label htmlFor="reset-email" className="block text-[11px] font-bold text-foreground uppercase tracking-widest mb-2">Email address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="email"
                  id="reset-email"
                  error={requestForm.formState.errors.email?.message}
                  className="pl-11"
                  placeholder="you@company.com"
                  {...requestForm.register('email')}
                />
              </div>
            </div>

            <button type="submit"
              disabled={requestForm.formState.isSubmitting}
              className="w-full py-3 rounded-lg text-sm font-bold text-white transition-all hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-2"
              style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}>
              {requestForm.formState.isSubmitting ? 'Sending reset link' : 'Send reset link'}
              {!requestForm.formState.isSubmitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">
            Remember your password?{' '}
            <Link to="/login" className="font-semibold hover:underline" style={{ color: 'var(--primary)' }}>Sign in</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden px-4 py-12 bg-background">
      <div className="relative w-full max-w-[420px] mb-8">
        <button onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold mb-5 transition-colors"
          style={{ color: 'var(--muted-foreground)' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--primary)'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--muted-foreground)'; }}>
          <ChevronRight size={13} className="rotate-180" /> Back to home
        </button>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-lg" style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}>M</div>
          <span className="font-bold text-foreground text-xl tracking-tight">Meetiva</span>
        </div>
      </div>

      <div className="relative w-full max-w-[420px] bg-card rounded-lg border border-border p-6">
        <h1 className="text-[26px] font-bold text-foreground tracking-tight mb-1">Choose new password</h1>
        <p className="text-sm text-muted-foreground mb-7">Must be at least 8 characters.</p>

        {serverError && (
          <div className="mb-5 rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {serverError}
          </div>
        )}

        <form onSubmit={resetForm.handleSubmit(handleResetSubmit)} className="space-y-5">
          <input type="hidden" {...resetForm.register('token')} />

          <div>
            <label htmlFor="new-password" className="block text-[11px] font-bold text-foreground uppercase tracking-widest mb-2">New password</label>
            <PasswordInput
              icon={<Lock size={18} />}
              id="new-password"
              error={resetForm.formState.errors.password?.message}
              placeholder="Minimum 8 characters"
              autoComplete="new-password"
              {...resetForm.register('password')}
            />
          </div>

          <div>
            <label htmlFor="confirm-password" className="block text-[11px] font-bold text-foreground uppercase tracking-widest mb-2">Confirm new password</label>
            <PasswordInput
              icon={<Lock size={18} />}
              id="confirm-password"
              error={resetForm.formState.errors.confirmPassword?.message}
              placeholder="Repeat your password"
              autoComplete="new-password"
              {...resetForm.register('confirmPassword')}
            />
          </div>

          <button type="submit"
            disabled={resetForm.formState.isSubmitting}
            className="w-full py-3 rounded-lg text-sm font-bold text-white transition-all hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-2"
            style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}>
            {resetForm.formState.isSubmitting ? 'Updating password' : 'Update password'}
            {!resetForm.formState.isSubmitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <div className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">
          Changed your mind?{' '}
          <Link to="/login" className="font-semibold hover:underline" style={{ color: 'var(--primary)' }}>Sign in</Link>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
