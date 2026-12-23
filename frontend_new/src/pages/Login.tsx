import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { isAxiosError } from 'axios';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

type LoginInput = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginInput) => {
    setError(null);
    setSubmitting(true);
    try {
      await api.post('/auth/login', values);
      toast.success('Welcome back.');
      navigate('/');
    } catch (err) {
      const message = isAxiosError(err)
        ? (err.response?.data?.message as string | undefined) ??
          'Sign-in failed. Try again.'
        : 'Sign-in failed. Try again.';
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const signInWithGoogle = () => {
    window.location.href = '/api/v1/auth/google/login';
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="max-w-[430px] w-full">
        <div className="card">
          <h1 className="text-3xl lg:text-4xl">Sign in</h1>
          <p className="mt-sm mb-xl text-ink-2">Enter your email and password.</p>
          {error && (
            <p className="mb-xl text-sm text-[var(--color-error)]" role="alert">
              {error}
            </p>
          )}
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-lg">
            <Input
              id="login-email"
              label="Email address"
              type="email"
              autoComplete="email"
              error={form.formState.errors.email?.message ?? undefined}
              {...form.register('email')}
            />
            <Input
              id="login-password"
              label="Password"
              type="password"
              autoComplete="current-password"
              error={form.formState.errors.password?.message ?? undefined}
              {...form.register('password')}
            />
            <Button
              type="submit"
              variant="primary"
              className="w-full"
              isLoading={submitting}
            >
              {submitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
          <Button
            type="button"
            variant="outline"
            className={cn('mt-xl w-full')}
            onClick={signInWithGoogle}
          >
            <svg
              width={20}
              height={20}
              viewBox="0 0 24 24"
              className="mr-2"
              aria-hidden="true"
            >
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-5.15 3.28-8.09zM12 23c2.9 0 5.3-1.2 7.1-3.2 1.8-1.9 2.8-4.5 2.8-7.3 0-2.7-1-5.2-2.8-7.1-1.9-1.9-4.4-3.1-7.1-3.1-2.7 0-5.2 1.2-7.1 3.1-1.8 1.9-2.8 4.5-2.8 7.3s1 5.2 2.8 7.1c1.9 1.9 4.4 3.1 7.1 3.1zm0-19.4c1.9 0 3.6.7 4.9 2.1 1.4 1.4 2.1 3.2 2.1 5.2s-.7 3.8-2.1 5.2c-1.3 1.3-3 2.1-4.9 2.1s-3.6-.7-4.9-2.1-2.1-3.2-2.1-5.2.7-3.8 2.1-5.2c1.3-1.4 3-2.1 4.9-2.1z" />
              <path fill="#34A853" d="M7.1 13.9c0 .6.1 1.2.2 1.8H2.2v.9c0 .5.2 1 .5 1.4.3.3.8.5 1.3.5s1-.2 1.4-.5l.5-.5c.3-.3.5-.8.5-1.4v-.9h2.9c.1.6.4 1.1.8 1.6.3.4.8.8 1.3 1s1.1.3 1.6.3.9-.2 1.3-.5c.7-.8 1.1-1.9 1.1-3.1 0-1.2-.4-2.3-1.1-3.1-.4-.7-1-1.1-1.7-1.4l-1.1-.5c-.7-.3-1.4-.4-2.1-.4-.7 0-1.4.1-2 .4-.6.3-1 .9-1 1.6 0 .6.1 1.1.3 1.6l.3.6z" />
              <path fill="#FBBC05" d="M4.4 18.3c.6.3 1.2.5 1.8.5s1.3-.2 1.8-.5c.4-.4.7-1 .7-1.6s-.2-1.2-.7-1.6l-.5-.5c-.4-.4-1-.7-1.6-.7s-1.2.3-1.6.7c-.4.4-.7 1-.7 1.6s.3 1.2.7 1.6m10.6-8.2c-.4.4-.7 1-.7 1.6s.3 1.2.7 1.6c.4.4 1 .7 1.6.7s1.2-.3 1.6-.7c.4-.4.7-1 .7-1.6s-.2-1.2-.7-1.6-1-.7-1.6-.7c-.6 0-1.2.2-1.6.5z" />
              <path fill="#EA4335" d="M13.1 7.1c0-.8.1-1.5.3-2.1h1.4c-.2.9-.6 1.7-1.2 2.3-.5.6-1.2 1-1.9 1.1-.4.1-.7.2-1.1.2zm1.5-2.1c0 .3.1.6.2.9.1.2.2.4.3.6h1.6c-.2-.7-.7-1.3-1.3-1.7-.5-.4-1.1-.7-1.8-.7-.3 0-.6.1-.9.1z" />
            </svg>
            Sign in with Google
          </Button>
          <p className="mt-xl text-center text-sm text-ink-2">
            Don't have an account?{' '}
            <a href="/register" className="font-semibold underline underline-offset-4">
              Create one
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
