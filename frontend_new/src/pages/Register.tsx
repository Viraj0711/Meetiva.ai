import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { isAxiosError } from 'axios';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(50),
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
});

type RegisterInput = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  const onSubmit = async (values: RegisterInput) => {
    setError(null);
    setSubmitting(true);
    try {
      await api.post('/auth/register', values);
      toast.success('Account created. Please sign in.');
      navigate('/login');
    } catch (err) {
      const message = isAxiosError(err)
        ? (err.response?.data?.message as string | undefined) ??
          'Registration failed. Try again.'
        : 'Registration failed. Try again.';
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="max-w-[430px] w-full">
        <div className="card">
          <h1 className="text-3xl lg:text-4xl">Create account</h1>
          <p className="mt-sm mb-xl text-ink-2">
            Name, email, and a password — that's it.
          </p>
          {error && (
            <p className="mb-xl text-sm text-[var(--color-error)]" role="alert">
              {error}
            </p>
          )}
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-lg">
            <Input
              id="register-name"
              label="Full name"
              type="text"
              autoComplete="name"
              error={form.formState.errors.name?.message ?? undefined}
              {...form.register('name')}
            />
            <Input
              id="register-email"
              label="Email address"
              type="email"
              autoComplete="email"
              error={form.formState.errors.email?.message ?? undefined}
              {...form.register('email')}
            />
            <Input
              id="register-password"
              label="Password"
              type="password"
              autoComplete="new-password"
              error={form.formState.errors.password?.message ?? undefined}
              {...form.register('password')}
            />
            <Button
              type="submit"
              variant="primary"
              className="w-full"
              isLoading={submitting}
            >
              {submitting ? 'Creating account…' : 'Create account'}
            </Button>
          </form>
          <p className="mt-xl text-center text-sm text-ink-2">
            Already have an account?{' '}
            <a href="/login" className="font-semibold underline underline-offset-4">
              Sign in
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
