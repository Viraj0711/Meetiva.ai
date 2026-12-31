import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

const PricingPage: React.FC = () => {
  const navigate = useNavigate();

  const plans = [
    {
      name: 'Free',
      price: '$0',
      period: '/month',
      desc: 'For individuals getting started.',
      features: ['5 meetings/month', 'AI summaries', 'Task extraction', 'Calendar sync'],
      cta: 'Get started',
      highlight: false,
    },
    {
      name: 'Pro',
      price: '$12',
      period: '/month',
      desc: 'For professionals who run meetings.',
      features: ['Unlimited meetings', 'Advanced analytics', 'Team workspaces', 'Priority support', 'Custom templates'],
      cta: 'Start free trial',
      highlight: true,
    },
    {
      name: 'Team',
      price: '$29',
      period: '/user/month',
      desc: 'For teams that need alignment.',
      features: ['Everything in Pro', 'Admin controls', 'SSO', 'Audit log', 'Dedicated support'],
      cta: 'Contact sales',
      highlight: false,
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-6 py-16">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-medium text-foreground tracking-tight">Pricing</h1>
          <p className="text-base text-muted-foreground mt-3 max-w-md mx-auto">
            Start free. Upgrade when you're ready. No hidden fees.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {plans.map((plan) => (
            <Card key={plan.name} className={`flex flex-col ${plan.highlight ? 'border-primary' : ''}`}>
              <div className="p-6 flex-1">
                {plan.highlight && (
                  <span className="inline-block text-xs font-medium text-primary bg-primary-muted px-2.5 py-1 rounded-full mb-4">
                    Most popular
                  </span>
                )}
                <h3 className="text-lg font-medium text-foreground">{plan.name}</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-3xl font-medium text-foreground">{plan.price}</span>
                  <span className="text-sm text-muted-foreground">{plan.period}</span>
                </div>
                <p className="text-sm text-muted-foreground mt-2">{plan.desc}</p>

                <ul className="mt-6 space-y-3">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm text-foreground">
                      <Check size={14} className="mt-0.5 text-muted-foreground flex-shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="p-6 pt-0">
                <Button
                  variant={plan.highlight ? 'primary' : 'outline'}
                  className="w-full"
                  onClick={() => navigate(plan.name === 'Team' ? '/contact' : '/register')}>
                  {plan.cta}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PricingPage;