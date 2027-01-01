import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Play, Zap, Target, Users, Brain, Calendar, FileText, Sun, Moon } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setTheme } from '@/store/slices/uiSlice';

const STEPS = [
  { n: '01', title: 'Upload or connect live meetings', desc: 'Drop recordings, transcripts, or call links directly into the workspace.' },
  { n: '02', title: 'AI extracts the signal', desc: 'Summaries, tasks, decisions, and priorities appear automatically.' },
  { n: '03', title: 'Momentum keeps moving', desc: 'Calendar sync, reminders, and ownership keep the entire team aligned.' },
];

const FEATURES = [
  { icon: Zap, title: 'Instant AI summaries', desc: 'Every recording becomes a structured summary in under 60 seconds. No editing. No templates. Just signal.', tags: ['Decisions captured', 'Context preserved', 'Shareable instantly'] },
  { icon: Target, title: 'Task extraction', desc: 'Owners, due dates, and priorities surface automatically from the conversation.', tags: ['Assign owners', 'Set due dates', 'Priority ranking'] },
  { icon: Calendar, title: 'Calendar sync', desc: 'Follow-up events created automatically in Google or Outlook.', tags: ['Google Calendar', 'Outlook', 'Two-way sync'] },
  { icon: Brain, title: 'Team intelligence', desc: 'Spot trends across meetings, teams, and velocity over time.', tags: ['Cross-meeting insights', 'Velocity tracking', 'Pattern detection'] },
  { icon: Users, title: 'Collaboration hub', desc: 'Shared workspaces so every teammate stays aligned and unblocked.', tags: ['Shared workspaces', 'Team comments', 'Real-time updates'] },
  { icon: FileText, title: 'Minutes & exports', desc: 'Professional minutes, PDF exports, and shareable links in one click.', tags: ['PDF export', 'Share links', 'Templates'] },
];

const LandingNew: React.FC = () => {
  const navigate = useNavigate();
  const [activeNav, setActiveNav] = useState<string | null>(null);
  const theme = useAppSelector((state) => state.ui.theme);
  const dispatch = useAppDispatch();

  const scrollTo = (id: string) => {
    setActiveNav(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* ── NAV ── */}
      <header className="relative z-20">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center text-primary-foreground font-display font-bold text-lg"
              style={{ background: 'var(--primary)' }}>M</div>
            <span className="font-display font-bold text-foreground text-xl tracking-tight">Meetiva</span>
          </div>
          <nav className="hidden md:flex items-center gap-1">
            {(['Features', 'Workflow', 'Pricing'] as const).map((l) => {
              const isActive = activeNav === l.toLowerCase();
              return (
                <Button
                  key={l}
                  variant="ghost"
                  size="sm"
                  onClick={() => scrollTo(l.toLowerCase())}
                  className={isActive ? 'text-primary font-medium' : 'text-muted-foreground hover:text-foreground'}
                >
                  {l}
                </Button>
              );
            })}
          </nav>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>
              Login
            </Button>
            <Button onClick={() => navigate('/register')} size="sm">
              Get started
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const next = theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light';
                dispatch(setTheme(next));
              }}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </Button>
          </div>
        </div>
      </header>

      {/* ── HERO ── */}
      <section id="hero" className="relative pt-10 pb-6 lg:pt-24 lg:pb-20">
        <div className="relative max-w-6xl mx-auto px-6">
          <div className="grid grid-cols-12 gap-10 lg:gap-16 items-center">
            <div className="col-span-12 lg:col-span-7 text-center lg:text-left">
              <h1 className="mb-6 font-display font-bold tracking-tight leading-[1.08] text-foreground"
                style={{ fontSize: 'clamp(36px, 4.5vw, 56px)' }}>
                Every meeting becomes
                <br />
                <span className="font-mono text-primary">a decision engine.</span>
              </h1>

              <p className="mb-8 text-lg text-muted-foreground leading-relaxed max-w-xl mx-auto lg:mx-0">
                Meetiva listens, extracts the signal, and hands your team summaries, tasks, and calendar sync — before you close the tab.
              </p>

              <div className="flex flex-wrap gap-3 justify-center lg:justify-start mb-8">
                <Button onClick={() => navigate('/register')} size="lg">
                  Start for free <ArrowRight size={16} />
                </Button>
                <Button variant="outline" size="lg" onClick={() => scrollTo('workflow')}>
                  <Play size={14} /> See how it works
                </Button>
              </div>

              <div className="flex items-center gap-3 justify-center lg:justify-start text-sm">
                <div className="text-muted-foreground">10,000+ teams</div>
                <div className="w-px h-4 bg-border mx-2"></div>
                <div className="text-muted-foreground">trust Meetiva every day</div>
              </div>
            </div>

            {/* RIGHT — Mockup */}
            <div className="col-span-12 lg:col-span-5 relative hidden lg:block">
              <Card className="rounded-lg overflow-hidden border-border"
                style={{ background: 'var(--background)' }}>
                <div className="border-b border-border px-4 py-2.5 flex items-center gap-3">
                  <div className="flex gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                    <div className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                    <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
                  </div>
                  <div className="flex-1 rounded-md py-1 px-3 text-[11px] text-muted-foreground" style={{ background: 'var(--muted)' }}>
                    app.meetiva.ai/workspace
                  </div>
                </div>
                <div className="p-5">
                  <Card className="border-border p-5 mb-4" style={{ background: 'var(--card)' }}>
                    <CardContent className="p-0">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-widest text-primary mb-0.5">Q3 Design Sync</div>
                          <div className="text-sm font-medium text-foreground">Product Review · Today</div>
                        </div>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-medium text-success border border-success/20 bg-success/5">Completed</span>
                      </div>
                      <div className="rounded-md p-3.5 mb-4 border border-border" style={{ background: 'var(--muted)' }}>
                        <div className="text-[10px] font-bold uppercase tracking-widest text-primary mb-1.5">AI Summary</div>
                        <p className="text-[12px] leading-relaxed text-foreground">Aligned on dashboard revisions. Sarah to finalize token system by Friday. James to review API endpoints before Thursday deploy.</p>
                      </div>
                      <div className="flex gap-1.5 flex-wrap">
                        {['3 tasks', '2 decisions', 'Calendar synced'].map(t => (
                          <span key={t} className="px-2 py-0.5 rounded-md text-[10px] font-medium text-primary border border-primary/20 bg-primary/5">{t}</span>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { icon: FileText, label: 'Summary ready', sub: '47s ago' },
                      { icon: Target, label: '3 tasks', sub: 'Assigned' },
                      { icon: Calendar, label: 'Synced', sub: '2 events' },
                    ].map(item => (
                      <Card key={item.label} className="rounded-md border-border p-3 flex flex-col gap-1.5" style={{ background: 'var(--card)' }}>
                        <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: 'var(--muted)' }}>
                          <item.icon size={13} style={{ color: 'var(--muted-foreground)' }} />
                        </div>
                        <div className="text-[11px] font-medium text-foreground">{item.label}</div>
                        <div className="text-[10px] text-muted-foreground">{item.sub}</div>
                      </Card>
                    ))}
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section id="features" className="py-14 lg:py-20">
        <div className="relative max-w-6xl mx-auto px-6">
          <div className="text-center mb-10 lg:mb-16">
            <span className="text-[11px] font-bold tracking-widest uppercase text-primary">01 · Built for momentum</span>
            <h2 className="mt-4 font-display font-bold tracking-tight leading-tight text-foreground"
              style={{ fontSize: 'clamp(32px, 4vw, 44px)' }}>
              Everything your team needs,<br />extracted automatically.
            </h2>
          </div>

          <div className="grid grid-cols-12 gap-5 lg:gap-6">
            {FEATURES.map((feature) => (
              <Card key={feature.title} className="col-span-12 md:col-span-6 lg:col-span-4 rounded-lg border-border p-6 lg:p-8 h-full"
                style={{ background: 'var(--card)' }}>
                <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-5" style={{ background: 'var(--muted)' }}>
                  <feature.icon size={22} style={{ color: 'var(--muted-foreground)' }} />
                </div>
                <div className="font-display font-semibold text-foreground text-lg mb-2">{feature.title}</div>
                <div className="text-sm text-muted-foreground leading-relaxed mb-5 max-w-sm">{feature.desc}</div>
                <div className="flex gap-2 flex-wrap">
                  {feature.tags.map(t => (
                    <span key={t} className="px-3 py-1 rounded-md text-[11px] font-medium text-muted-foreground border border-border">{t}</span>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ── WORKFLOW ── */}
      <section id="workflow" className="py-14 lg:py-20">
        <div className="relative max-w-5xl mx-auto px-6">
          <div className="text-center mb-10 lg:mb-16">
            <span className="text-[11px] font-bold tracking-widest uppercase text-primary">02 · Workflow</span>
            <h2 className="mt-4 font-display font-bold tracking-tight leading-tight text-foreground"
              style={{ fontSize: 'clamp(32px, 4vw, 44px)' }}>
              From upload to action<br />in three steps.
            </h2>
          </div>

          <div className="relative grid grid-cols-12 gap-8">
            {STEPS.map((step, i) => (
              <div key={step.n} className="col-span-12 md:col-span-4 flex flex-col items-center text-center">
                <div className="relative w-12 h-12 rounded-full flex items-center justify-center mb-6"
                  style={{ background: i === 1 ? 'var(--primary)' : 'var(--card)', color: i === 1 ? 'white' : 'var(--primary)', border: i === 1 ? 'none' : '1px solid var(--border)' }}>
                  <span className="text-sm font-display font-bold">{step.n}</span>
                </div>
                <Card className="rounded-lg border-border p-6 w-full" style={{ background: 'var(--card)' }}>
                  <div className="font-display font-semibold text-foreground text-sm mb-2">{step.title}</div>
                  <div className="text-sm text-muted-foreground leading-relaxed">{step.desc}</div>
                </Card>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PRICING ── */}
      <section id="pricing" className="py-14 lg:py-20">
        <div className="relative max-w-5xl mx-auto px-6">
          <div className="text-center mb-10 lg:mb-16">
            <span className="text-[11px] font-bold tracking-widest uppercase text-primary">03 · Pricing</span>
            <h2 className="mt-4 font-display font-bold tracking-tight leading-tight text-foreground"
              style={{ fontSize: 'clamp(32px, 4vw, 44px)' }}>
              Transparent plans for<br />every stage of growth.
            </h2>
            <p className="mt-4 text-base text-muted-foreground max-w-sm mx-auto leading-relaxed">
              Start free. Upgrade when you're ready. No hidden fees, no enterprise surprises.
            </p>
          </div>

          <div className="text-center max-w-2xl mx-auto">
            <Card className="rounded-lg border-border p-10 lg:p-14" style={{ background: 'var(--card)' }}>
              <CardContent className="p-0">
                <h3 className="font-display font-bold text-foreground text-2xl lg:text-3xl mb-4">
                  Contact us for pricing
                </h3>
                <p className="text-lg text-muted-foreground leading-relaxed mb-8 max-w-md mx-auto">
                  We tailor our plans to your team's unique needs. Get in touch and we'll create a custom plan that fits perfectly.
                </p>
                <Button
                  onClick={() => navigate('/contact')}
                  size="lg"
                  className="w-full sm:w-auto py-3.5 px-8 rounded-lg text-sm font-bold"
                >
                  Get in touch
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t border-border bg-background">
        <div className="max-w-6xl mx-auto px-6 py-10 lg:py-16">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-8 lg:mb-12">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2.5 mb-5">
                <div className="w-9 h-9 rounded-lg flex items-center justify-center text-primary-foreground font-display font-bold text-lg"
                  style={{ background: 'var(--primary)' }}>M</div>
                <span className="font-display font-bold text-foreground text-xl">Meetiva AI</span>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed max-w-[200px]">
                The AI-powered meeting workspace built for momentum.
              </p>
            </div>

            {[
              { heading: 'Product', links: ['Features', 'Workflow', 'Pricing', 'Changelog'] as const },
              { heading: 'Company', links: ['About', 'Blog', 'Careers', 'Press'] },
              { heading: 'Legal', links: ['Privacy', 'Terms', 'Security', 'Cookies'] },
            ].map(col => (
              <div key={col.heading}>
                <div className="text-[10px] font-bold uppercase tracking-widest mb-4 text-foreground">{col.heading}</div>
                <div className="space-y-3">
                  {col.links.map(l => (
                    <Button
                      key={l}
                      variant="ghost"
                      size="sm"
                      className="w-full justify-start px-0 h-auto text-sm text-muted-foreground hover:text-foreground"
                      onClick={() => {
                        if (col.heading === 'Product' && l === 'Changelog') {
                          navigate('/changelog');
                        } else if (col.heading === 'Product') {
                          scrollTo(l.toLowerCase());
                        } else if (col.heading === 'Company') {
                          navigate(`/${l.toLowerCase()}`);
                        } else if (col.heading === 'Legal' && l === 'Privacy') {
                          navigate('/privacy');
                        } else if (col.heading === 'Legal' && l === 'Terms') {
                          navigate('/terms');
                        } else if (col.heading === 'Legal') {
                          navigate(`/${l.toLowerCase()}`);
                        }
                      }}
                    >
                      {l}
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 border-t border-border">
            <div className="text-xs text-muted-foreground">© 2026 Meetiva, Inc. All rights reserved.</div>
            <div className="flex items-center gap-5">
              {['Twitter', 'LinkedIn'].map(s => (
                <Button key={s} variant="ghost" size="sm" className="h-auto px-0 text-xs font-medium text-muted-foreground hover:text-foreground"
                  onClick={() => navigate(`/${s.toLowerCase()}`)}>
                  {s}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingNew;
