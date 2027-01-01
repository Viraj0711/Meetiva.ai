import React, { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { ChevronRight, ArrowRight, Check, Lock, Mail } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { Button } from '@/components/ui/Button';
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
      <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 bg-background">
        <div className="w-full max-w-[420px]">
          <div className="bg-card rounded-xl border border-border p-8 text-center">
            <div className="w-12 h-12 rounded-lg bg-success flex items-center justify-center text-success-foreground mx-auto mb-4">
              <Check className="w-6 h-6" />
            </div>
            <h1 className="font-medium text-lg mb-2">
              {token ? 'Password updated' : 'Check your inbox'}
            </h1>
            <p className="text-sm text-muted-foreground mb-6">
              {token
                ? 'Your password has been updated successfully. You can now sign in with your new password.'
                : "If an account with that email exists, we've sent a password reset link. Please check your inbox and spam folder."}
            </p>
            <Button onClick={() => navigate('/login')} className="w-full">
              Back to sign in
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 bg-background">
      <div className="w-full max-w-[420px]">
        <div className="flex items-center gap-2 mb-8">
          <button onClick={() => navigate('/')}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors">
            <ChevronRight size={13} className="rotate-180" /> Back
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground text-sm font-medium">M</div>
            <span className="font-medium text-foreground text-lg">Meetiva</span>
          </div>
        </div>

        <div className="bg-card rounded-xl border border-border p-8">
          {step === 'request' ? (
            <>
              <h1 className="font-medium text-lg mb-2">Reset password</h1>
              <p className="text-sm text-muted-foreground mb-6">Enter the email you used to sign up.</p>

              {serverError && (
                <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                  {serverError}
                </div>
              )}

              <form onSubmit={requestForm.handleSubmit(handleRequestSubmit)} className="space-y-5">
                <div>
                  <label htmlFor="reset-email" className="block text-xs font-medium text-foreground mb-2">Email address</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                    <Input
                      type="email"
                      id="reset-email"
                      error={requestForm.formState.errors.email?.message}
                      className="pl-10"
                      placeholder="you@company.com"
                      {...requestForm.register('email')}
                    />
                  </div>
                </div>

                <button type="submit"
                  disabled={requestForm.formState.isSubmitting}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-medium text-primary-foreground bg-primary hover:bg-primary-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                  {requestForm.formState.isSubmitting ? 'Sending reset link…' : 'Send reset link'}
                  {!requestForm.formState.isSubmitting && <ArrowRight className="h-4 w-4" />}
                </button>
              </form>

              <div className="mt-6 border-t border-border pt-6 text-center text-sm text-muted-foreground">
                Remember your password?{' '}
                <Link to="/login" className="font-medium text-primary hover:underline">Sign in</Link>
              </div>
            </>
          ) : (
            <>
              <h1 className="font-medium text-lg mb-2">Choose new password</h1>
              <p className="text-sm text-muted-foreground mb-6">Must be at least 8 characters.</p>

              {serverError && (
                <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                  {serverError}
                </div>
              )}

              <form onSubmit={resetForm.handleSubmit(handleResetSubmit)} className="space-y-5">
                <input type="hidden" {...resetForm.register('token')} />

                <div>
                  <label htmlFor="new-password" className="block text-xs font-medium text-foreground mb-2">New password</label>
                  <PasswordInput
                    icon={<Lock size={16} />}
                    id="new-password"
                    error={resetForm.formState.errors.password?.message}
                    placeholder="Minimum 8 characters"
                    autoComplete="new-password"
                    {...resetForm.register('password')}
                  />
                </div>

                <div>
                  <label htmlFor="confirm-password" className="block text-xs font-medium text-foreground mb-2">Confirm new password</label>
                  <PasswordInput
                    icon={<Lock size={16} />}
                    id="confirm-password"
                    error={resetForm.formState.errors.confirmPassword?.message}
                    placeholder="Repeat your password"
                    autoComplete="new-password"
                    {...resetForm.register('confirmPassword')}
                  />
                </div>

                <button type="submit"
                  disabled={resetForm.formState.isSubmitting}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-medium text-primary-foreground bg-primary hover:bg-primary-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                  {resetForm.formState.isSubmitting ? 'Updating password…' : 'Update password'}
                  {!resetForm.formState.isSubmitting && <ArrowRight className="h-4 w-4" />}
                </button>
              </form>

              <div className="mt-6 border-t border-border pt-6 text-center text-sm text-muted-foreground">
                Changed your mind?{' '}
                <Link to="/login" className="font-medium text-primary hover:underline">Sign in</Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
