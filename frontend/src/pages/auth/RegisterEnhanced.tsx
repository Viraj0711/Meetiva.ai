import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRegister } from '@/hooks/useAuth';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { toast } from 'sonner';

const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const registerMutation = useRegister();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);

  const handleSubmit = async () => {
    try {
      await registerMutation.mutateAsync({ name, email, password: pw });
      toast.success('Account created. Check your email to verify.');
      navigate(`/verify-email?email=${encodeURIComponent(email)}`);
    } catch (err) {
      const e = err as { message?: string };
      setError(e?.message || 'Registration failed. Please try again.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 bg-background">
      <div className="w-full max-w-[400px]">
        <div className="flex items-center gap-2 mb-8">
          <a href="/" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
            ← Back
          </a>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center text-primary-foreground text-sm font-medium">M</div>
            <span className="font-medium text-foreground text-lg">Meetiva</span>
          </div>
        </div>

        <div className="bg-card rounded-xl border border-border p-8">
          <h1 className="font-medium text-lg mb-2">Create account</h1>
          <p className="text-sm text-muted-foreground mb-8">Get started with your free workspace.</p>

          <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-5">
            <Input id="register-name" label="Name" type="text" value={name} error={error} onChange={(e) => { setError(undefined); setName(e.target.value); }} />
            <Input id="register-email" label="Email" type="email" value={email} error={error} onChange={(e) => { setError(undefined); setEmail(e.target.value); }} />

            <div className="mb-1">
              <label htmlFor="register-password" className="block text-xs font-medium text-foreground">Password</label>
            </div>
            <PasswordInput id="register-password" placeholder="Create a password" value={pw} onChange={(e) => { setError(undefined); setPw(e.target.value); }} autoComplete="new-password" />

            <button type="submit" disabled={registerMutation.isPending}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-medium text-primary-foreground bg-primary hover:bg-primary-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
              {registerMutation.isPending ? 'Creating…' : 'Create account'}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <button onClick={() => navigate('/login')} className="font-medium text-primary hover:underline">
              Sign in
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
