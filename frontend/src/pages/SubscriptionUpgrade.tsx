import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Crown,
  Star,
  X,
  Upload,
  ShieldCheck,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useSubscription, useUpgradeToPro, useCurrentUser } from '@/hooks/useAuth';

const TIERS = [
  {
    name: 'Free',
    price: '$0',
    period: 'forever',
    icon: Star,
    features: [
      { text: '5 meetings per month', included: true },
      { text: 'AI summaries', included: true },
      { text: 'Minutes extraction', included: true },
      { text: 'Minutes PDF', included: true },
      { text: 'Team collaboration', included: false },
      { text: 'Calendar sync', included: false },
      { text: 'Analytics dashboard', included: false },
    ],
    cta: 'Current plan',
    highlight: false,
  },
  {
    name: 'Team',
    price: '$29',
    period: '/seat per month',
    icon: Crown,
    features: [
      { text: '15 meetings per month', included: true },
      { text: 'AI summaries', included: true },
      { text: 'Task extraction', included: true },
      { text: 'Excel export', included: true },
      { text: 'Team collaboration', included: true },
      { text: 'Calendar sync', included: true },
      { text: 'Analytics dashboard', included: true },
    ],
    cta: 'Upgrade to Team',
    highlight: true,
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: 'tailored',
    icon: ShieldCheck,
    features: [
      { text: 'Everything in Team', included: true },
      { text: 'SSO / SAML', included: true },
      { text: 'Dedicated support', included: true },
      { text: 'Custom onboarding', included: true },
      { text: 'Policy controls', included: true },
    ],
    cta: 'Contact sales',
    highlight: false,
  },
];

const SubscriptionUpgrade: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { data: subscription } = useSubscription();
  const { data: currentUser } = useCurrentUser();
  const upgradeMutation = useUpgradeToPro();

  const [showConfirm, setShowConfirm] = useState(false);
  const isAlreadySubscribed = subscription?.isSubscribed;
  const isUpgrading = upgradeMutation.isPending;

  const handleUpgrade = () => {
    setShowConfirm(true);
  };

  const handleConfirmUpgrade = async () => {
    setShowConfirm(false);
    try {
      await upgradeMutation.mutateAsync('TEAM');
    } catch {
      // Toast handles the error message
    }
  };

  const limitRedirected =
    (location.state as { reason?: string } | null)?.reason === 'meeting-limit';

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6 py-6">
      {limitRedirected && (
        <Card className="p-6">
          <p className="font-medium text-sm mb-3">You've reached your free meeting limit</p>
          <p className="text-sm text-muted-foreground">
            You've used all 5 free meetings this month, so that action was blocked. Upgrade to Team for unlimited meetings, team collaboration, and calendar sync.
          </p>
        </Card>
      )}
      <ConfirmDialog
        isOpen={showConfirm}
        onOpenChange={(open) => setShowConfirm(open)}
        title="Upgrade to Team?"
        description="This will upgrade your account to the Team tier, giving you unlimited meetings, team collaboration, and calendar sync."
        confirmText="Yes, upgrade to Team"
        cancelText="Cancel"
        onConfirm={handleConfirmUpgrade}
        onCancel={() => setShowConfirm(false)}
      />

      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-muted"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      <div className="text-center mb-8">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-lg bg-primary flex items-center justify-center text-primary-foreground text-xl font-medium">
          <Crown size={16} />
        </div>
        <h1 className="mt-6 font-medium text-xl">Upgrade your workspace</h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground leading-relaxed">
          Unlock unlimited meetings, team collaboration, calendar sync, and analytics — upgrade to Team for your workspace.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-3 lg:gap-8">
        {TIERS.map((tier) => {
          const Icon = tier.icon;
          const isCurrentPlan = tier.name === 'Free' && !isAlreadySubscribed;

          return (
            <Card
              key={tier.name}
              className={`p-8 h-full flex flex-col ${
                tier.highlight ? 'border-primary bg-primary/5' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-lg bg-muted/50">
                    <Icon size={18} className="text-muted-foreground" />
                  </div>
                  <div>
                    <h2 className="font-medium text-base">{tier.name}</h2>
                    <p className="text-sm text-muted-foreground">
                      {tier.price} <span className="text-xs text-muted-foreground">/{tier.period}</span>
                    </p>
                  </div>
                </div>

                {isCurrentPlan && (
                  <span className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                    Current
                  </span>
                )}
                {tier.highlight && !isAlreadySubscribed && (
                  <span className="rounded-full border border-primary px-2.5 py-0.5 text-xs font-medium text-primary">
                    Recommended
                  </span>
                )}
              </div>

              <div className="mt-8 space-y-3 flex-1">
                {tier.features.map((feature) => (
                  <div key={feature.text} className="flex items-center gap-3">
                    {feature.included ? (
                      <CheckCircle2 size={16} className="shrink-0 text-muted-foreground" />
                    ) : (
                      <X size={16} className="shrink-0 text-muted-foreground" />
                    )}
                    <span className="text-sm text-foreground">
                      {feature.text}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-8">
                {isAlreadySubscribed ? (
                  <Button disabled className="w-full" variant="outline" size="lg">
                    You're on Team
                  </Button>
                ) : (
                  <>
                    {tier.highlight ? (
                      <Button
                        onClick={handleUpgrade}
                        disabled={isUpgrading}
                        className="w-full"
                        size="lg"
                      >
                        {isUpgrading ? 'Upgrading…' : 'Upgrade to Team'}
                      </Button>
                    ) : isCurrentPlan ? (
                      <Button disabled className="w-full" size="lg" variant="outline">
                        Current plan
                      </Button>
                    ) : (
                      <Button
                        onClick={() => navigate('/contact')}
                        className="w-full"
                        size="lg"
                        variant="outline"
                      >
                        Contact sales
                      </Button>
                    )}
                  </>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {!isAlreadySubscribed && (
        <Card className="p-8 mt-8">
          <div className="flex items-start gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-muted/50">
              <ShieldCheck size={16} className="text-muted-foreground" />
            </div>
            <div className="flex-1">
              <h2 className="font-medium text-base">How the upgrade works</h2>
              <p className="text-sm text-muted-foreground mt-2">
                Since there's no payment gateway connected yet, upgrades are handled through an admin-controlled flow.
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                Your current email on file: <span className="font-medium">{currentUser?.email || '…'}</span>
              </p>
            </div>
          </div>
        </Card>
      )}

      <div className="flex flex-wrap items-center justify-center gap-4 mt-8">
        <Button variant="outline" onClick={() => navigate('/dashboard/upload')}>
          <Upload className="mr-2 h-4 w-4" />
          Upload a meeting
        </Button>
        <Button onClick={() => navigate('/dashboard')}>
          Go to dashboard
        </Button>
      </div>
    </div>
  );
};

export default SubscriptionUpgrade;
