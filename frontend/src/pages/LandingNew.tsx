import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Play, Zap, Target, Users, Brain, Calendar, FileText } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';

const STEPS = [
  { n: '01', title: 'Upload or connect live meetings', desc: 'Drop recordings, transcripts, or call links directly into the workspace.' },
  { n: '02', title: 'AI extracts the signal', desc: 'Summaries, tasks, decisions, and priorities appear automatically.' },
  { n: '03', title: 'Momentum keeps moving', desc: 'Calendar sync, reminders, and ownership keep the entire team aligned.' },
];

const TESTIMONIALS = [
  { quote: 'Meetiva cut our post-meeting admin time in half. Summaries are accurate and tasks sync directly into our calendar.', name: 'Sarah K.', role: 'Head of Product, Vercel', initials: 'SK' },
  { quote: 'The AI extracts exactly the right signal. Our team spends zero time writing recaps and 100% time executing.', name: 'James L.', role: 'Engineering Lead, Linear', initials: 'JL' },
  { quote: 'It feels like having an executive assistant in every meeting. The quality of decisions we capture has improved dramatically.', name: 'Priya M.', role: 'COO, Notion', initials: 'PM' },
];


const FEATURES = [
  { icon: Zap, title: 'Instant AI summaries', desc: 'Every recording becomes a structured summary in under 60 seconds. No editing. No templates. Just signal.', tags: ['Decisions captured', 'Context preserved', 'Shareable instantly'], color: 'primary' },
  { icon: Target, title: 'Task extraction', desc: 'Owners, due dates, and priorities surface automatically from the conversation.', tags: ['Assign owners', 'Set due dates', 'Priority ranking'], color: 'accent' },
  { icon: Calendar, title: 'Calendar sync', desc: 'Follow-up events created automatically in Google or Outlook.', tags: ['Google Calendar', 'Outlook', 'Two-way sync'], color: 'success' },
  { icon: Brain, title: 'Team intelligence', desc: 'Spot trends across meetings, teams, and velocity over time.', tags: ['Cross-meeting insights', 'Velocity tracking', 'Pattern detection'], color: 'secondary' },
  { icon: Users, title: 'Collaboration hub', desc: 'Shared workspaces so every teammate stays aligned and unblocked.', tags: ['Shared workspaces', 'Team comments', 'Real-time updates'], color: 'warning' },
  { icon: FileText, title: 'Minutes & exports', desc: 'Professional minutes, PDF exports, and shareable links in one click.', tags: ['PDF export', 'Share links', 'Templates'], color: 'primary' },
];

function GlobalStyles() {
  return (
    <style>{`
      @keyframes float {
        0%,100% { transform: translateY(0px) rotate(0deg); }
        40%      { transform: translateY(-10px) rotate(0.8deg); }
        70%      { transform: translateY(-5px) rotate(-0.5deg); }
      }
      @keyframes float-slow {
        0%,100% { transform: translateY(0px); }
        50%      { transform: translateY(-8px); }
      }
      @keyframes pulse-ring {
        0%   { transform: scale(1); opacity: 0.6; }
        100% { transform: scale(2.2); opacity: 0; }
      }
      @keyframes ping-slow {
        0%   { transform: scale(1); opacity: 0.4; }
        100% { transform: scale(1.8); opacity: 0; }
      }
      .card-float   { animation: float 7s ease-in-out infinite; }
      .premium-card { transition: transform 0.25s ease, box-shadow 0.25s ease; }
      .premium-card:hover { transform: translateY(-4px); }
      .live-dot::after {
        content: '';
        position: absolute; inset: 0;
        border-radius: 50%;
        background: var(--accent);
        animation: pulse-ring 1.8s ease-out infinite;
      }
      .ping-circle {
        animation: ping-slow 2s ease-out infinite;
      }
    `}</style>
  );
}

const LandingNew: React.FC = () => {
  const navigate = useNavigate();
  const [activeNav, setActiveNav] = useState<string | null>(null);

  const scrollTo = (id: string) => {
    setActiveNav(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-background">
      <GlobalStyles />

      {/* ── NAV ── */}
      <header className="sticky top-0 z-50 border-b border-border/50"
        style={{ background: 'rgba(250,245,255,0.85)', backdropFilter: 'blur(20px)' }}>
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-primary-foreground font-display font-bold text-lg"
              style={{ background: 'linear-gradient(135deg, var(--primary), var(--secondary))' }}>M</div>
            <span className="font-display font-bold text-foreground text-xl tracking-tight">Meetiva</span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-primary/10 text-primary">AI</span>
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
                  className={isActive ? 'bg-primary/10 text-primary' : ''}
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
          </div>
        </div>
      </header>

      {/* ── HERO ── */}
      <section id="hero" className="relative overflow-hidden pt-10 pb-6 lg:pt-20 lg:pb-16">
        <div className="absolute inset-0 pointer-events-none opacity-50"
          style={{ backgroundImage: 'radial-gradient(circle, rgba(124,58,237,0.07) 1.5px, transparent 1.5px)', backgroundSize: '28px 28px' }} />
        <div className="absolute -top-40 right-[-80px] w-[680px] h-[680px] rounded-full pointer-events-none blur-[50px]"
          style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.14) 0%, transparent 65%)' }} />
        <div className="absolute top-32 right-32 w-[360px] h-[360px] rounded-full pointer-events-none blur-[60px]"
          style={{ background: 'radial-gradient(circle, rgba(8,145,178,0.1) 0%, transparent 70%)' }} />

        <div className="relative max-w-6xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div className="text-center lg:text-left">
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full mb-5 mx-auto lg:mx-0"
                style={{ background: 'rgba(124,58,237,0.08)', border: '1px solid rgba(124,58,237,0.15)' }}>
                <span className="relative w-2 h-2 flex-shrink-0">
                  <span className="live-dot absolute inset-0 rounded-full" style={{ background: 'var(--accent)' }} />
                  <span className="relative block w-2 h-2 rounded-full" style={{ background: 'var(--accent)' }} />
                </span>
                <span className="text-[11px] font-bold tracking-widest uppercase text-primary">AI Meeting Intelligence — Now in Beta</span>
              </div>

              <h1 className="mb-6 font-display font-bold tracking-tight leading-[1.08] text-foreground"
                style={{ fontSize: 'clamp(36px, 4.5vw, 56px)' }}>
                Every meeting becomes
                <br />
                <span className="text-gradient-primary">a decision engine.</span>
              </h1>

              <p className="mb-7 text-lg text-muted-foreground leading-relaxed max-w-xl mx-auto lg:mx-0"
                style={{ fontSize: 18, lineHeight: 1.72 }}>
                Meetiva listens, extracts the signal, and hands your team summaries, tasks, and calendar sync — before you close the tab.
              </p>

              <div className="flex flex-wrap gap-3 justify-center lg:justify-start mb-7">
                <Button onClick={() => navigate('/register')} size="lg">
                  Start for free <ArrowRight size={16} />
                </Button>
                <Button variant="outline" size="lg" onClick={() => scrollTo('workflow')}>
                  <Play size={14} /> See how it works
                </Button>
              </div>

              <div className="flex items-center gap-3 justify-center lg:justify-start">
                <div className="flex -space-x-2">
                  {['var(--primary)', 'var(--secondary)', 'var(--accent)', 'var(--success)'].map((c, i) => (
                    <div key={i} className="w-8 h-8 rounded-full border-2 border-background flex items-center justify-center text-primary-foreground text-[10px] font-bold"
                      style={{ background: c }}>
                    {['SK','JL','PM','AR'][i]}
                  </div>
                  ))}
                </div>
                <div className="hidden sm:block">
                  <div className="text-sm font-bold text-foreground">10,000+ teams</div>
                  <div className="text-xs text-muted-foreground">trust Meetiva every day</div>
                </div>
              </div>
            </div>

            {/* RIGHT — Mockup */}
            <div className="relative hidden lg:block">
              <Card className="card-float rounded-2xl overflow-hidden border-primary/10" hover padding={false}
                style={{ boxShadow: '0 0 0 1px rgba(124,58,237,0.06), 0 40px 100px rgba(124,58,237,0.16), 0 8px 24px rgba(0,0,0,0.06)' }}>
                <div className="border-b px-4 py-2.5 flex items-center gap-3"
                  style={{ background: 'rgba(124,58,237,0.04)', borderColor: 'rgba(124,58,237,0.1)' }}>
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-red-400" />
                    <div className="w-3 h-3 rounded-full bg-yellow-400" />
                    <div className="w-3 h-3 rounded-full bg-green-400" />
                  </div>
                  <div className="flex-1 rounded-lg py-1 px-3 text-[11px] text-muted-foreground" style={{ background: 'rgba(124,58,237,0.08)' }}>
                    app.meetiva.ai/workspace
                  </div>
                </div>
                <div className="p-5" style={{ background: 'rgba(124,58,237,0.04)' }}>
                  <Card className="mb-3 border-primary/10 shadow-elevation-1" padding={false}
                    style={{ background: 'white', borderColor: 'rgba(124,58,237,0.1)', boxShadow: '0 2px 12px rgba(124,58,237,0.08)' }}>
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-widest mb-0.5 text-primary">Product Review · Today</div>
                          <div className="text-sm font-bold text-foreground">Q3 Design Sync</div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-success/10 text-success border border-success/20">Completed</span>
                      </div>
                      <div className="rounded-xl p-3.5 mb-3" style={{ background: 'rgba(124,58,237,0.08)', border: '1px solid rgba(124,58,237,0.15)' }}>
                        <div className="text-[10px] font-bold uppercase tracking-widest mb-1.5 text-primary">✦ AI Summary</div>
                        <p className="text-[12px] leading-relaxed text-foreground">Aligned on dashboard revisions. Sarah to finalize token system by Friday. James to review API endpoints before Thursday deploy.</p>
                      </div>
                      <div className="flex gap-1.5 flex-wrap">
                        {['3 tasks','2 decisions','Calendar synced'].map(t => (
                          <span key={t} className="px-2.5 py-1 rounded-full text-[10px] font-semibold"
                            style={{ background: 'rgba(124,58,237,0.1)', color: 'var(--primary)', border: '1px solid rgba(124,58,237,0.15)' }}>{t}</span>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { icon: FileText, label: 'Summary ready', sub: '47s ago', color: 'primary' },
                      { icon: Target, label: '3 tasks', sub: 'Assigned', color: 'accent' },
                      { icon: Calendar, label: 'Synced', sub: '2 events', color: 'success' },
                    ].map(item => (
                      <Card key={item.label} className="bg-white rounded-xl p-3 flex flex-col gap-1.5 hover-lift"
                        style={{ border: `1px solid ${item.color === 'primary' ? 'var(--primary)' : item.color === 'accent' ? 'var(--accent)' : 'var(--success)'}10`, boxShadow: `0 2px 8px ${item.color === 'primary' ? 'var(--primary)' : item.color === 'accent' ? 'var(--accent)' : 'var(--success)'}08` }}>
                        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${item.color === 'primary' ? 'var(--primary)' : item.color === 'accent' ? 'var(--accent)' : 'var(--success)'}12` }}>
                          <item.icon size={13} style={{ color: item.color === 'primary' ? 'var(--primary)' : item.color === 'accent' ? 'var(--accent)' : 'var(--success)' }} />
                        </div>
                        <div className="text-[11px] font-bold text-foreground">{item.label}</div>
                        <div className="text-[10px] text-muted-foreground">{item.sub}</div>
                      </Card>
                    ))}
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>

        <div className="relative max-w-6xl mx-auto px-6 pt-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { v: '99.9%', l: 'Transcription accuracy', icon: Target, color: 'primary' },
              { v: '< 60s', l: 'Time to first summary', icon: Zap, color: 'secondary' },
              { v: '47%', l: 'Faster task follow-through', icon: ArrowRight, color: 'accent' },
              { v: '10k+', l: 'Teams onboarded', icon: Users, color: 'success' },
            ].map(s => (
              <Card key={s.l} className="bg-white rounded-2xl p-5 flex items-start gap-3 hover-lift"
                style={{ border: `1px solid ${s.color === 'primary' ? 'var(--primary)' : s.color === 'secondary' ? 'var(--secondary)' : s.color === 'accent' ? 'var(--accent)' : 'var(--success)'}12`, boxShadow: `0 2px 8px ${s.color === 'primary' ? 'var(--primary)' : s.color === 'secondary' ? 'var(--secondary)' : s.color === 'accent' ? 'var(--accent)' : 'var(--success)'}08, 0 8px 24px ${s.color === 'primary' ? 'var(--primary)' : s.color === 'secondary' ? 'var(--secondary)' : s.color === 'accent' ? 'var(--accent)' : 'var(--success)'}05` }}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${s.color === 'primary' ? 'var(--primary)' : s.color === 'secondary' ? 'var(--secondary)' : s.color === 'accent' ? 'var(--accent)' : 'var(--success)'}12` }}>
                  <s.icon size={18} style={{ color: s.color === 'primary' ? 'var(--primary)' : s.color === 'secondary' ? 'var(--secondary)' : s.color === 'accent' ? 'var(--accent)' : 'var(--success)' }} />
                </div>
                <div>
                  <div className="text-2xl font-bold tracking-tight leading-none mb-1" style={{ color: s.color === 'primary' ? 'var(--primary)' : s.color === 'secondary' ? 'var(--secondary)' : s.color === 'accent' ? 'var(--accent)' : 'var(--success)' }}>{s.v}</div>
                  <div className="text-xs text-muted-foreground leading-snug">{s.l}</div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section id="features" className="relative py-14 lg:py-20 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-50"
          style={{ backgroundImage: 'radial-gradient(circle, rgba(124,58,237,0.07) 1.5px, transparent 1.5px)', backgroundSize: '28px 28px' }} />
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse 70% 50% at 50% 0%, rgba(124,58,237,0.08) 0%, transparent 60%)' }} />

        <div className="relative max-w-6xl mx-auto px-6">
          <div className="text-center mb-10 lg:mb-16">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full mb-3 mx-auto"
              style={{ background: 'rgba(124,58,237,0.08)', border: '1px solid rgba(124,58,237,0.15)' }}>
              <span className="text-[11px] font-bold tracking-widest uppercase text-primary">Built for momentum</span>
            </div>
            <h2 className="font-display font-bold text-foreground tracking-tight leading-tight"
              style={{ fontSize: 'clamp(32px, 4vw, 44px)' }}>
              Everything your team needs,<br />extracted automatically.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6">
            {FEATURES.map((feature) => (
              <Card key={feature.title} className="relative rounded-2xl overflow-hidden premium-card p-6 lg:p-8 h-full"
                style={{
                  background: `linear-gradient(135deg, ${feature.color === 'primary' ? 'var(--primary)' : feature.color === 'secondary' ? 'var(--secondary)' : feature.color === 'accent' ? 'var(--accent)' : feature.color === 'success' ? 'var(--success)' : 'var(--warning)'}06 0%, white 55%)`,
                  border: `1px solid ${feature.color === 'primary' ? 'var(--primary)' : feature.color === 'secondary' ? 'var(--secondary)' : feature.color === 'accent' ? 'var(--accent)' : feature.color === 'success' ? 'var(--success)' : 'var(--warning)'}18`,
                  boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 8px 24px rgba(124,58,237,0.08), inset 0 1px 0 rgba(255,255,255,0.9)',
                }}>
                <div className="absolute top-0 left-0 right-0 h-[3px] rounded-t-[28px]" style={{ background: `linear-gradient(90deg, ${feature.color === 'primary' ? 'var(--primary)' : feature.color === 'secondary' ? 'var(--secondary)' : feature.color === 'accent' ? 'var(--accent)' : feature.color === 'success' ? 'var(--success)' : 'var(--warning)'})` }} />
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-5" style={{ background: `${feature.color === 'primary' ? 'var(--primary)' : feature.color === 'secondary' ? 'var(--secondary)' : feature.color === 'accent' ? 'var(--accent)' : feature.color === 'success' ? 'var(--success)' : 'var(--warning)'}14`, boxShadow: `0 4px 14px ${feature.color === 'primary' ? 'var(--primary)' : feature.color === 'secondary' ? 'var(--secondary)' : feature.color === 'accent' ? 'var(--accent)' : feature.color === 'success' ? 'var(--success)' : 'var(--warning)'}22` }}>
                  <feature.icon size={22} style={{ color: feature.color === 'primary' ? 'var(--primary)' : feature.color === 'secondary' ? 'var(--secondary)' : feature.color === 'accent' ? 'var(--accent)' : feature.color === 'success' ? 'var(--success)' : 'var(--warning)' }} />
                </div>
                <div className="font-display font-semibold text-foreground text-lg mb-2">{feature.title}</div>
                <div className="text-sm text-muted-foreground leading-relaxed mb-5 max-w-sm">{feature.desc}</div>
                <div className="flex gap-2 flex-wrap">
                  {feature.tags.map(t => (
                    <span key={t} className="px-3 py-1.5 rounded-full text-[11px] font-semibold"
                      style={{ background: `${feature.color === 'primary' ? 'var(--primary)' : feature.color === 'secondary' ? 'var(--secondary)' : feature.color === 'accent' ? 'var(--accent)' : feature.color === 'success' ? 'var(--success)' : 'var(--warning)'}0D`, color: feature.color === 'primary' ? 'var(--primary)' : feature.color === 'secondary' ? 'var(--secondary)' : feature.color === 'accent' ? 'var(--accent)' : feature.color === 'success' ? 'var(--success)' : 'var(--warning)', border: `1px solid ${feature.color === 'primary' ? 'var(--primary)' : feature.color === 'secondary' ? 'var(--secondary)' : feature.color === 'accent' ? 'var(--accent)' : feature.color === 'success' ? 'var(--success)' : 'var(--warning)'}18` }}>{t}</span>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ── WORKFLOW ── */}
      <section id="workflow" className="relative py-14 lg:py-20 overflow-hidden"
        style={{ background: 'linear-gradient(180deg, var(--background) 0%, rgba(124,58,237,0.03) 50%, var(--background) 100%)' }}>
        <div className="absolute inset-0 pointer-events-none opacity-50"
          style={{ backgroundImage: 'radial-gradient(circle, rgba(124,58,237,0.07) 1.5px, transparent 1.5px)', backgroundSize: '28px 28px' }} />

        <div className="relative max-w-5xl mx-auto px-6">
          <div className="text-center mb-10 lg:mb-16">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full mb-3 mx-auto"
              style={{ background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.15)' }}>
              <span className="text-[11px] font-bold tracking-widest uppercase" style={{ color: 'var(--secondary)' }}>Workflow</span>
            </div>
            <h2 className="font-display font-bold text-foreground tracking-tight leading-tight"
              style={{ fontSize: 'clamp(32px, 4vw, 44px)' }}>
              From upload to action<br />in three steps.
            </h2>
          </div>

          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="hidden md:block absolute top-[26px] left-[calc(16.67%+28px)] right-[calc(16.67%+28px)] h-[2px] pointer-events-none"
              style={{ background: 'linear-gradient(90deg, var(--primary), var(--secondary), var(--accent))', opacity: 0.28 }} />

            {STEPS.map((step, i) => (
              <div key={step.n} className="flex flex-col items-center text-center">
                <div className="relative w-14 h-14 rounded-full flex items-center justify-center mb-6"
                  style={i === 1
                    ? { background: 'linear-gradient(135deg, var(--primary), var(--secondary))', boxShadow: '0 8px 24px rgba(124,58,237,0.4)' }
                    : { background: 'white', border: `2px solid rgba(124,58,237,0.15)`, boxShadow: '0 4px 12px rgba(124,58,237,0.1)' }}>
                  <span className="text-sm font-display font-bold" style={{ color: i === 1 ? 'white' : 'var(--primary)' }}>{step.n}</span>
                  {i === 1 && (
                    <div className="ping-circle absolute inset-0 rounded-full" style={{ background: 'rgba(124,58,237,0.15)' }} />
                  )}
                </div>
                <Card className="bg-white rounded-2xl p-6 w-full hover-lift"
                  style={{ border: '1px solid rgba(124,58,237,0.12)', boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 8px 24px rgba(124,58,237,0.08), inset 0 1px 0 rgba(255,255,255,0.9)' }}>
                  <div className="font-display font-semibold text-foreground text-sm mb-2">{step.title}</div>
                  <div className="text-sm text-muted-foreground leading-relaxed">{step.desc}</div>
                </Card>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <section className="relative py-14 lg:py-20">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-10 lg:mb-16">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full mb-3 mx-auto"
              style={{ background: 'rgba(8,145,178,0.08)', border: '1px solid rgba(8,145,178,0.15)' }}>
              <span className="text-[11px] font-bold tracking-widest uppercase" style={{ color: 'var(--accent)' }}>Loved by teams</span>
            </div>
            <h2 className="font-display font-bold text-foreground tracking-tight leading-tight"
              style={{ fontSize: 'clamp(32px, 4vw, 44px)' }}>What our customers say</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6">
            {TESTIMONIALS.map((t, i) => (
              <Card key={t.name}
                className={`relative flex flex-col gap-5 ${i === 1 ? 'md:-translate-y-4' : ''}`}
                style={{
                  border: `1px solid rgba(124,58,237,0.1)`,
                  boxShadow: i === 1 ? '0 20px 60px rgba(124,58,237,0.14), 0 4px 12px rgba(0,0,0,0.04)' : '0 1px 3px rgba(0,0,0,0.04), 0 8px 24px rgba(124,58,237,0.08), inset 0 1px 0 rgba(255,255,255,0.9)'
                }}>
                <div style={{ fontSize: 72, lineHeight: 0.7, color: 'rgba(124,58,237,0.15)', fontFamily: 'Georgia, serif' }}>"</div>
                <div className="flex gap-1">
                  {[...Array(5)].map((_, si) => (
                    <span key={si} style={{ color: 'var(--accent)', fontSize: 14 }}>★</span>
                  ))}
                </div>
                <p className="text-base text-foreground leading-relaxed flex-1">"{t.quote}"</p>
                <div className="flex items-center gap-3 pt-5" style={{ borderTop: '1px solid rgba(124,58,237,0.08)' }}>
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-primary-foreground text-xs font-bold flex-shrink-0"
                    style={{
                      background: i === 0 ? 'linear-gradient(135deg, var(--primary), var(--secondary))' : i === 1 ? 'linear-gradient(135deg, var(--accent), var(--warning))' : 'linear-gradient(135deg, var(--secondary), var(--primary))',
                      boxShadow: `0 4px 12px ${i === 0 ? 'var(--primary)' : i === 1 ? 'var(--accent)' : 'var(--secondary)'}30`
                    }}>
                    {t.initials}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-foreground">{t.name}</div>
                    <div className="text-[11px] text-muted-foreground">{t.role}</div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ── PRICING ── */}
      <section id="pricing" className="relative py-14 lg:py-20 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-50"
          style={{ backgroundImage: 'radial-gradient(circle, rgba(124,58,237,0.07) 1.5px, transparent 1.5px)', backgroundSize: '28px 28px' }} />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] rounded-full pointer-events-none blur-[40px]"
          style={{ background: 'radial-gradient(ellipse, rgba(124,58,237,0.09) 0%, transparent 65%)' }} />

        <div className="relative max-w-5xl mx-auto px-6">
          <div className="text-center mb-10 lg:mb-16">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full mb-3 mx-auto"
              style={{ background: 'rgba(124,58,237,0.08)', border: '1px solid rgba(124,58,237,0.15)' }}>
              <span className="text-[11px] font-bold tracking-widest uppercase text-primary">Pricing</span>
            </div>
            <h2 className="font-display font-bold text-foreground tracking-tight leading-tight"
              style={{ fontSize: 'clamp(32px, 4vw, 44px)' }}>
              Transparent plans for<br />every stage of growth.
            </h2>
            <p className="mt-4 text-base text-muted-foreground max-w-sm mx-auto leading-relaxed">
              Start free. Upgrade when you're ready. No hidden fees, no enterprise surprises.
            </p>
          </div>

          <div className="text-center max-w-2xl mx-auto">
            <Card className="bg-white border-primary/10 shadow-elevation-1"
              style={{ background: 'white', borderColor: 'rgba(124,58,237,0.1)', boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 8px 24px rgba(124,58,237,0.08), inset 0 1px 0 rgba(255,255,255,0.9)' }}>
              <CardContent className="p-10 lg:p-14">
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6"
                  style={{ background: 'rgba(124,58,237,0.1)', boxShadow: '0 4px 14px rgba(124,58,237,0.2)' }}>
                  <span className="text-2xl">💬</span>
                </div>
                <h3 className="font-display font-bold text-foreground text-2xl lg:text-3xl mb-4">
                  Contact us for pricing
                </h3>
                <p className="text-lg text-muted-foreground leading-relaxed mb-8 max-w-md mx-auto">
                  We tailor our plans to your team's unique needs. Get in touch and we'll create a custom plan that fits perfectly.
                </p>
                <Button
                  onClick={() => navigate('/contact')}
                  size="lg"
                  className="w-full sm:w-auto py-3.5 px-8 rounded-xl text-sm font-bold transition-all hover:opacity-90 active:scale-[0.98]"
                >
                  Get in touch
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer style={{ borderTop: '1px solid rgba(124,58,237,0.08)', background: 'var(--background)' }}>
        <div className="max-w-6xl mx-auto px-6 py-10 lg:py-16">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-8 lg:mb-12">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2.5 mb-5">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-primary-foreground font-display font-bold text-lg"
                  style={{ background: 'linear-gradient(135deg, var(--primary), var(--secondary))' }}>M</div>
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
                      className="w-full justify-start px-0 h-auto text-sm"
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

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8"
            style={{ borderTop: '1px solid rgba(124,58,237,0.08)' }}>
            <div className="text-xs text-muted-foreground">© 2026 Meetiva, Inc. All rights reserved.</div>
            <div className="flex items-center gap-5">
              {['Twitter', 'LinkedIn'].map(s => (
                <Button key={s} variant="ghost" size="sm" className="h-auto px-0 text-xs font-medium"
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