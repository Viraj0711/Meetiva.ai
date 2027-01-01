import React from 'react';
import { useNavigate } from 'react-router-dom';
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
      features: ['5 meetings per month', 'AI summaries', 'Task extraction', 'Calendar sync'],
      cta: 'Get started',
      href: '/register',
    },
    {
      name: 'Pro',
      price: '$12',
      period: '/month',
      desc: 'For professionals who run meetings.',
      features: ['Unlimited meetings', 'Advanced analytics', 'Team workspaces', 'Priority support'],
      cta: 'Start free trial',
      href: '/register',
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="text-center mb-12 sm:mb-16">
          <h1 className="font-medium text-xl sm:text-2xl mb-4">Simple pricing</h1>
          <p className="text-muted-foreground">Start free. Upgrade when you're ready.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {plans.map((plan) => (
            <Card key={plan.name} className="border border-border p-6 sm:p-8">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-medium text-lg">{plan.name}</h3>
                  <p className="text-sm text-muted-foreground">{plan.desc}</p>
                </div>
                <div className="text-right">
                  <span className="text-2xl sm:text-3xl font-medium">{plan.price}</span>
                  <span className="text-sm text-muted-foreground">{plan.period}</span>
                </div>
              </div>
              <ul className="space-y-4 mb-8">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-3 text-sm text-foreground">
                    <span className="mt-0.5 shrink-0">·</span>
                    {f}
                  </li>
                ))}
              </ul>
              <Button className="w-full" onClick={() => navigate(plan.href)}>
                {plan.cta}
              </Button>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PricingPage;
