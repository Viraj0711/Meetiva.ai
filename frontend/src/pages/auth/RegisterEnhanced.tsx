import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronRight, ArrowRight, Check, Building2, User, ArrowLeft } from 'lucide-react';
import { useRegister } from '@/hooks/useAuth';
import { authService } from '@/services';
import { Input } from '@/components/ui/Input';
import { toast } from 'sonner';
import { apiClient } from '@/services/api.client';

const GRAD = '#5B3FD6';
const GRAD2 = '#8B5CF6';

type Step = 'type' | 'individual' | 'organization' | 'pending';

const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const registerMutation = useRegister();
  const [searchParams] = useSearchParams();
  const inviteEmail = searchParams.get('email');
  const [step, setStep] = useState<Step>(inviteEmail ? 'individual' : 'type');
  const [name, setName] = useState('');
  const [email, setEmail] = useState(inviteEmail ?? '');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [orgName, setOrgName] = useState('');
  const [orgEmail, setOrgEmail] = useState('');

  const handleIndividualSubmit = async () => {
    if (!name.trim()) {
      toast.error('Please enter your full name.');
      return;
    }
    if (!email.trim()) {
      toast.error('Please enter your email address.');
      return;
    }
    if (pw.length < 8) {
      toast.error('Password must be at least 8 characters.');
      return;
    }
    if (pw !== pw2) {
      toast.error('Passwords do not match.');
      return;
    }
    try {
      await registerMutation.mutateAsync({ name: name.trim(), email: email.trim(), password: pw });
      navigate(`/verify-email?email=${encodeURIComponent(email.trim())}`);
    } catch {
      // Error toast is already dispatched by useRegister.onError
    }
  };

  const handleOrganizationSubmit = async () => {
    if (!orgName.trim() || !orgEmail.trim()) {
      toast.error('Please fill in all fields.');
      return;
    }
    try {
      await apiClient.post('/organizations/request', { name: orgName, contactEmail: orgEmail });
      setStep('pending');
    } catch (err) {
      const e = err as { message?: string };
      toast.error(e?.message || 'Failed to submit request');
    }
  };

  if (step === 'pending') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden px-4 py-12 bg-background">
        <div className="relative w-full max-w-[440px] bg-card rounded-lg border border-border p-6 text-center">
          <div className="w-12 h-12 rounded-lg mx-auto mb-4 flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}>
            <Check className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-3">Request Submitted</h1>
          <p className="text-sm text-muted-foreground mb-2">
            Thank you for your interest in Meetiva Enterprise, <strong>{orgName}</strong>.
          </p>
          <p className="text-sm text-muted-foreground mb-6">
            Our team will review your request and contact you at <strong>{orgEmail}</strong> with your Admin credentials.
          </p>
          <button onClick={() => navigate('/login')}
            className="w-full py-3 rounded-lg text-sm font-bold text-white transition-all hover:opacity-90"
            style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}>
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden px-4 py-12 bg-background">
      <div className="relative w-full max-w-[440px] mb-8">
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

      <div className="relative w-full max-w-[440px] bg-card rounded-lg border border-border p-6">
        {step === 'type' && (
          <>
            <h1 className="text-[26px] font-bold text-foreground tracking-tight mb-1">Create your account</h1>
            <p className="text-sm text-muted-foreground mb-7">Join thousands of teams that never miss a moment.</p>

            <div className="space-y-3">
              <button onClick={() => setStep('individual')}
                className="w-full flex items-center gap-4 p-4 rounded-lg border border-border text-left transition-all hover:border-primary/50 hover:bg-muted"
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--primary)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)'; }}>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--muted)' }}>
                  <User size={18} style={{ color: 'var(--muted-foreground)' }} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-foreground">Individual</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Personal workspace for you and your team</p>
                </div>
                <ArrowRight size={16} className="text-muted-foreground" />
              </button>

              <button onClick={() => setStep('organization')}
                className="w-full flex items-center gap-4 p-4 rounded-lg border border-border text-left transition-all hover:border-primary/50 hover:bg-muted"
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--primary)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)'; }}>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--muted)' }}>
                  <Building2 size={18} style={{ color: 'var(--muted-foreground)' }} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-foreground">Organization</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Enterprise plan with role-based access control</p>
                </div>
                <ArrowRight size={16} className="text-muted-foreground" />
              </button>
            </div>
          </>
        )}

        {step === 'individual' && (
          <>
            <div className="flex items-center gap-2 mb-5">
              <button onClick={() => setStep('type')} className="p-1 rounded-lg hover:bg-muted transition-colors">
                <ArrowLeft size={16} style={{ color: 'var(--primary)' }} />
              </button>
              <h1 className="text-[26px] font-bold text-foreground tracking-tight">Create your account</h1>
            </div>
            <p className="text-sm text-muted-foreground mb-7">Join thousands of teams that never miss a moment.</p>

            <form onSubmit={(e) => { e.preventDefault(); handleIndividualSubmit(); }} className="space-y-4">
              <Input id="reg-name" label="Full name" placeholder="Jane Smith" value={name} onChange={(e) => setName(e.target.value)} />

              <Input id="reg-email" label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />

              <div className="grid grid-cols-2 gap-3">
                <Input id="reg-password" label="Password" placeholder="Create" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
                <Input id="reg-confirm-password" label="Confirm" placeholder="Repeat" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" />
              </div>

              <button type="submit" disabled={registerMutation.isPending}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-lg text-sm font-bold text-white transition-all hover:opacity-90 hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}>
                {registerMutation.isPending ? 'Creating...' : 'Create free workspace'} <ArrowRight size={15} />
              </button>

              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-border" />
                <span className="text-[11px] text-muted-foreground">or</span>
                <div className="flex-1 h-px bg-border" />
              </div>

              <button
                onClick={authService.googleLoginRedirect}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold border border-border bg-card transition-all"
                style={{ borderColor: 'var(--border)' }}
                onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'var(--primary)'; el.style.background = 'var(--muted)'; }}
                onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'var(--border)'; el.style.background = 'var(--card)'; }}>
                <span className="rounded-full flex items-center justify-center text-[8px] font-black text-white flex-shrink-0" style={{ background: '#4285F4', width: 18, height: 18 }}>G</span>
                Google
              </button>
            </form>
          </>
        )}

        {step === 'organization' && (
          <>
            <div className="flex items-center gap-2 mb-5">
              <button onClick={() => setStep('type')} className="p-1 rounded-lg hover:bg-muted transition-colors">
                <ArrowLeft size={16} style={{ color: 'var(--primary)' }} />
              </button>
              <h1 className="text-[26px] font-bold text-foreground tracking-tight">Enterprise Request</h1>
            </div>
            <p className="text-sm text-muted-foreground mb-7">Tell us about your organization. We'll set up your Enterprise workspace.</p>

            <form onSubmit={(e) => { e.preventDefault(); handleOrganizationSubmit(); }} className="space-y-4">
              <Input id="org-name" label="Organization Name" placeholder="Acme Corp" value={orgName} onChange={(e) => setOrgName(e.target.value)} />

              <Input id="org-email" label="Contact Email" type="email" placeholder="admin@acme.com" value={orgEmail} onChange={(e) => setOrgEmail(e.target.value)} />

              <button type="submit"
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-lg text-sm font-bold text-white transition-all hover:opacity-90 hover:scale-[1.01] active:scale-[0.98]"
                style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}>
                Submit Request <ArrowRight size={15} />
              </button>

              <p className="text-center text-xs text-muted-foreground">
                Our team will review your request and contact you with Admin credentials.
              </p>
            </form>
          </>
        )}

        <p className="mt-7 text-center text-sm text-muted-foreground">
          Already have an account?{' '}
          <button onClick={() => navigate('/login')} className="font-bold hover:underline" style={{ color: 'var(--primary)' }}>
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
