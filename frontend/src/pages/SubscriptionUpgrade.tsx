import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  Crown,
  Sparkles,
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
    color: 'text-muted-foreground',
    features: [
      { text: '5 meetings/month', included: true },
      { text: 'AI summaries', included: true },
      { text: 'Minutes Extraction', included: true },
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
    period: '/seat/mo',
    icon: Crown,
    color: 'text-primary',
    features: [
      { text: '15 meetings/month', included: true },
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
    color: 'text-primary',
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
    <div className="relative mx-auto max-w-6xl space-y-10 bg-background">
      {limitRedirected && (
        <div className="flex items-start gap-4 rounded-lg border border-warning/20 bg-warning/10 p-4">
          <div className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-warning/20">
            <Sparkles className="h-5 w-5 text-warning-foreground" />
          </div>
          <div>
            <p className="text-sm font-bold text-warning-foreground">
              You've reached your free meeting limit
            </p>
            <p className="mt-1 text-sm leading-6 text-warning-foreground">
              You've used all 5 free meetings this month, so that action was
              blocked. Upgrade to Team for unlimited meetings, team
              collaboration, and calendar sync.
            </p>
          </div>
        </div>
      )}
      <ConfirmDialog
        isOpen={showConfirm}
        onOpenChange={(open) => setShowConfirm(open)}
        title="Upgrade to Team?"
        description="This will upgrade your account to the Team tier, giving you unlimited meetings, team collaboration, and calendar sync. This action cannot be undone automatically."
        confirmText="Yes, upgrade to Team"
        cancelText="Cancel"
        variant="default"
        onConfirm={handleConfirmUpgrade}
        onCancel={() => setShowConfirm(false)}
      />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <button
          onClick={() => navigate(-1)}
          className="mb-6 inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <div className="text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-[1.75rem] bg-primary/10 shadow-[0_18px_40px_rgba(91,63,214,0.2)]">
            <Crown className="h-8 w-8 text-primary" />
          </div>
          <h1 className="mt-6 font-display text-4xl font-bold tracking-tight text-foreground md:text-5xl">
            Upgrade your workspace
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg leading-8 text-muted-foreground">
            Unlock unlimited meetings, team collaboration, calendar sync, and analytics —
            upgrade to Team for your workspace.
          </p>
        </div>
      </motion.div>

      {/* Tier comparison cards */}
      <div className="grid gap-6 grid-cols-1 md:grid-cols-3 lg:gap-8">
        {TIERS.map((tier, index) => {
          const Icon = tier.icon;
          const isCurrentPlan = tier.name === 'Free' && !isAlreadySubscribed;
          const isTargetPlan = tier.highlight;
          const isCurrentTarget =
            isTargetPlan && isAlreadySubscribed;

          return (
            <motion.div
              key={tier.name}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 * (index + 1), ease: [0.22, 1, 0.36, 1] }}
              className="h-full"
            >
               <Card
                 className={`relative overflow-hidden p-8 h-full flex flex-col ${
                   tier.highlight
                     ? 'border-primary/50 bg-primary/5'
                     : 'bg-card'
                 }`}
               >
                 {tier.highlight && (
                   <>
                     <div className="absolute right-[-3rem] top-[-3rem] h-32 w-32 rounded-full bg-primary/5 blur-[12px]" />
                     <div className="absolute -inset-[1px] rounded-lg border border-primary/15 pointer-events-none" />
                   </>
                 )}

                 <div className="relative flex flex-col h-full">
                   <div className="flex items-center justify-between">
                     <div className="flex items-center gap-3">
                       <div
                         className={`grid h-12 w-12 place-items-center rounded-lg ${
                           tier.highlight
                             ? 'bg-primary/10'
                             : 'bg-muted'
                         }`}
                       >
                         <Icon className={`h-6 w-6 ${tier.color}`} />
                       </div>
                       <div>
                         <h2 className="text-2xl font-bold text-foreground">{tier.name}</h2>
                         <p className="text-sm text-muted-foreground">
                           {tier.price}
                           <span className="text-muted-foreground">/{tier.period}</span>
                         </p>
                       </div>
                     </div>

                     {isCurrentPlan && (
                       <span className="rounded-lg border border-border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                         Current
                       </span>
                     )}
                     {isCurrentTarget && (
                       <span className="rounded-lg border border-primary/50 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                         Active
                       </span>
                     )}
                     {tier.highlight && !isAlreadySubscribed && (
                       <span className="rounded-lg border border-primary/50 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                         Recommended
                       </span>
                     )}
                   </div>

                   <div className="mt-8 space-y-3 flex-1">
                     {tier.features.map((feature) => (
                       <div key={feature.text} className="flex items-center gap-3">
                         {feature.included ? (
                           <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />
                         ) : (
                           <X className="h-5 w-5 shrink-0 text-muted-foreground" />
                         )}
                         <span
                           className={`text-sm ${
                             feature.included ? 'text-foreground' : 'text-muted-foreground'
                           }`}
                         >
                           {feature.text}
                         </span>
                       </div>
                     ))}
                   </div>

                   <div className="mt-8">
                     {isAlreadySubscribed ? (
                       <Button disabled className="w-full" variant="outline" size="lg">
                         <Crown className="mr-2 h-4 w-4 text-primary" />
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
                             variant="default"
                           >
                             {isUpgrading ? (
                               'Upgrading…'
                             ) : (
                               <>
                                 <Sparkles className="mr-2 h-4 w-4" />
                                 Upgrade to Team
                               </>
                             )}
                           </Button>
                         ) : isCurrentPlan ? (
                           <Button
                             disabled
                             className="w-full"
                             size="lg"
                             variant="outline"
                           >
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
                 </div>
               </Card>
             </motion.div>
           );
         })}
      </div>

      {/* Admin contact section */}
      {!isAlreadySubscribed && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          <Card className="overflow-hidden p-8">
            <div className="relative">
              <div className="flex items-start gap-5">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-primary/10">
                  <ShieldCheck className="h-7 w-7 text-primary" />
                </div>
                <div className="flex-1">
                  <h2 className="text-xl font-semibold text-foreground">
                    How the upgrade works
                  </h2>
                  <p className="mt-3 text-sm leading-7 text-muted-foreground">
                    Since there's no payment gateway connected yet, upgrades are
                    handled through an admin-controlled flow. If your account email
                    matches the <code className="rounded-lg bg-muted px-2 py-0.5 font-mono text-xs text-primary">ADMIN_EMAIL</code>{' '}
                    environment variable configured on the server, the
                    <strong className="text-foreground"> Upgrade to Team</strong> button above
                    will upgrade your account immediately.
                  </p>
                  <p className="mt-3 text-sm leading-7 text-muted-foreground">
                    If your email doesn't match, the server will return a 403
                    error. In that case, ask your workspace admin to either:
                  </p>
                  <ul className="mt-3 list-inside space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-lg bg-primary/10 text-xs text-primary">
                        1
                      </span>
                      Set <code className="rounded-lg bg-muted px-2 py-0.5 font-mono text-xs text-primary">ADMIN_EMAIL</code> in the server's{' '}
                      <code className="rounded-lg bg-muted px-2 py-0.5 font-mono text-xs text-primary">.env</code> to match your account email, or
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-lg bg-primary/10 text-xs text-primary">
                        2
                      </span>
                      Upgrade you to Team or Enterprise via the database
                    </li>
                  </ul>
                  <p className="mt-4 text-xs text-muted-foreground">
                    Your current email on file:{' '}
                    <span className="font-mono text-muted-foreground">
                      {currentUser?.email || '…'}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </Card>
        </motion.div>
      )}

      {/* Quick actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-wrap items-center justify-center gap-4 -mt-4"
      >
        <Button variant="default" className="rounded-lg" onClick={() => navigate('/dashboard/upload')}>
          <Upload className="mr-2 h-4 w-4" />
          Upload a meeting
        </Button>
        <Button variant="outline" className="rounded-lg" onClick={() => navigate('/dashboard')}>
          Go to dashboard
        </Button>
      </motion.div>
    </div>
  );
};

export default SubscriptionUpgrade;
