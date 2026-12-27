import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import { Play, Zap, FileText, CheckCircle2, ArrowRight, Sparkles } from 'lucide-react';
import Footer from '@/components/layout/Footer';

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

// Real meeting data from the product's fixtures.
const MEETING = {
  title: 'Q3 Product Roadmap Review',
  date: formatDate('2026-12-01T09:00:00Z'),
  participants: ['Sarah Lin', 'Marcus Okoro', 'Priya Nair'],
  segments: [
    { speaker: 'Sarah', text: 'Thanks everyone for joining. Let me walk through the Q3 roadmap.', time: '9:00 am' },
    { speaker: 'Marcus', text: 'From engineering the biggest risk is the onboarding migration.', time: '9:14 am' },
    { speaker: 'Priya', text: 'I can have the design specs ready by Friday.', time: '9:28 am' },
  ],
  summary:
    'The team confirmed a mid-October launch, flagged the onboarding migration as the top engineering risk, and assigned the onboarding redesign as the top priority.',
  tasks: [
    { title: 'Draft Q3 roadmap document', assignee: 'Sarah Lin', due: 'Dec 8' },
    { title: 'Share roadmap with stakeholders', assignee: 'Marcus Okoro', due: 'Dec 10' },
    { title: 'Finish onboarding checklist', assignee: 'Priya Nair', due: 'Dec 7' },
  ],
} as const;

function TranscriptSegment({ segment }: { segment: { speaker: string; text: string; time: string } }) {
  return (
    <div className="flex gap-[16px] items-start mb-[16px] last:mb-0">
      <span className="flex-shrink-0 size-[16px] text-[var(--text-xs)] text-accent font-medium leading-none">
        {segment.speaker}
      </span>
      <div className="min-w-0">
        <p className="text-sm text-ink leading-snug">{segment.text}</p>
        <span className="text-[var(--text-xs)] text-muted">{segment.time}</span>
      </div>
    </div>
  );
}

function ProductPreview() {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={cn(
        'relative rounded-[var(--radius-card)] glass p-6',
        hovered ? 'border-accent/50 shadow-[0_0_40px_color-mix(in_oklab,var(--color-accent)_35%,transparent)]' : '',
        'transition-all duration-500 ease-out',
      )}
    >
      <div className="flex items-center gap-[8px] mb-[24px]">
        <div className="h-2 w-2 rounded-full bg-accent animate-pulse" />
        <h3 className="font-medium text-ink tracking-tight">{MEETING.title}</h3>
        <span className="ml-auto text-[var(--text-xs)] text-muted">{MEETING.date}</span>
      </div>

      <div className="space-y-[16px] mb-[24px] border-y border-rule py-[16px]">
        {MEETING.segments.map((seg, i) => (
          <TranscriptSegment key={i} segment={seg} />
        ))}
      </div>

      <div className="space-y-[16px]">
        <div className="flex items-center gap-[8px] mb-[8px]">
          <Sparkles className="h-3 w-3 text-accent" />
          <p className="text-[var(--text-xs)] text-muted font-medium">Summary</p>
        </div>
        <p className="text-sm text-ink-2 leading-snug">{MEETING.summary}</p>
      </div>

      <div className="mt-[24px] border-t border-rule pt-[16px] space-y-[8px]">
        <p className="text-[var(--text-xs)] text-muted font-medium">Action items</p>
        <ul className="space-y-[8px]">
          {MEETING.tasks.map((task, i) => (
            <li key={i} className="flex items-start gap-[8px]">
              <div className="flex-shrink-0 size-[16px] rounded-full border border-accent/50 bg-accent/10 flex items-center justify-center mt-[1px]">
                <CheckCircle2 className="h-3 w-3 text-accent" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <div className="text-sm text-ink">{task.title}</div>
                <div className="text-[var(--text-xs)] text-muted">
                  {task.assignee} • {task.due}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const FEATURES = [
  {
    title: 'Transcription',
    desc: 'Searchable, speaker-labeled transcripts of every meeting, ready in minutes.',
    icon: Zap,
  },
  {
    title: 'Summary',
    desc: 'Decisions, key moments, and owners extracted automatically from the conversation.',
    icon: FileText,
  },
  {
    title: 'Tasks',
    desc: 'Action items with assignees and due dates, tracked until done.',
    icon: CheckCircle2,
  },
  {
    title: 'Exports',
    desc: 'Shareable minutes and PDFs in one click, with full transcript attached.',
    icon: ArrowRight,
  },
];

const STEPS = [
  { n: '01', title: 'Upload', text: 'Drop a recording or connect your calendar.' },
  { n: '02', title: 'Transcribe', text: 'Speech-to-text with speaker labels, ready in minutes.' },
  { n: '03', title: 'Analyze', text: 'Summaries, decisions, and tasks surface on their own.' },
  { n: '04', title: 'Act', text: 'Assign owners, set due dates, follow up to done.' },
];

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink selection:bg-accent/30 selection:text-accent-ink">
      {/* ── Navigation ── */}
      <nav className="fixed top-0 left-0 right-0 z-[400] bg-paper/80 backdrop-blur-md border-b border-rule">
        <div className="container flex h-16 items-center justify-between">
          <Link to="/" className="font-display tracking-display font-light text-ink text-xl">
            Meetiva
          </Link>
          <div className="flex items-center gap-4">
            <Link
              to="/login"
              className="text-ink-2 hover:text-ink hover:underline text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              Sign in
            </Link>
            <Button size="lg" onClick={() => navigate('/register')}>
              Get started
            </Button>
          </div>
        </div>
      </nav>

      <main className="flex-1 relative z-10">
        {/* ── Hero ── */}
        <section className="relative overflow-hidden bg-paper">
          {/* Ambient light — viewport-filling glows behind content */}
          <div className="absolute inset-0 -z-10 overflow-hidden">
            <div className="absolute top-[-25%] left-[-15%] w-[700px] h-[700px] rounded-full bg-[var(--ambient-accent)] blur-[120px] animate-pulse" />
            <div className="absolute bottom-[-25%] right-[-15%] w-[900px] h-[900px] rounded-full bg-[var(--ambient-accent-soft)] blur-[160px]" />
            <div className="absolute top-[40%] left-[55%] w-[600px] h-[600px] rounded-full bg-[var(--ambient-ink)] blur-[140px] animate-[spin_20s_linear_infinite]" />
          </div>

          <div className="container relative z-10">
            <div className="grid gap-[64px] lg:grid-cols-2 lg:items-center">
              <div className="max-w-[46rem] relative z-10">
                <Badge variant="outline" size="sm" className="inline-block mb-[32px]">
                  AI meeting intelligence
                </Badge>
                <h1 className="text-[var(--text-display)] font-display font-light tracking-display text-ink leading-[1.05] mb-[32px]">
                  Meetings that turn into work.
                </h1>
                <p className="text-[var(--text-lead)] text-ink-2 leading-snug mb-[48px] max-w-[42rem]">
                  Transcribe every meeting, extract summaries and action items, and track them to
                  done — without taking a single note.
                </p>
                <div className="flex flex-col sm:flex-row gap-[16px]">
                  <Button size="lg" className="w-full sm:w-auto" onClick={() => navigate('/register')}>
                    Start free <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full sm:w-auto"
                    onClick={() => navigate('/register')}
                  >
                    <Play className="mr-2 h-4 w-4" />
                    Watch demo
                  </Button>
                </div>
                <div className="mt-[48px] flex items-center gap-[24px] text-[var(--text-xs)] text-muted">
                  <div className="flex items-center gap-[2px]">
                    <span className="size-[6px] rounded-full bg-accent animate-pulse" />
                    <span>SOC2 compliant</span>
                  </div>
                  <span className="h-[16px] w-[1px] bg-rule-2" />
                  <span>Free forever tier</span>
                </div>
              </div>
              <div className="relative z-10 lg:max-w-none">
                <ProductPreview />
              </div>
            </div>
          </div>
        </section>

        {/* ── Features ── */}
        <section className="py-[96px] border-t border-rule relative">
          <div className="container">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-[40px] mb-[80px]">
              <div className="max-w-[46rem]">
                <h2 className="text-[var(--text-section)] font-display font-light tracking-display text-ink leading-tight mb-[16px]">
                  Everything a meeting needs.
                </h2>
                <p className="text-[var(--text-lead)] text-ink-2 leading-snug">
                  From recording to action items, every step happens in one place.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[24px]">
              {FEATURES.map((feature) => (
                <div
                  key={feature.title}
                  className={cn(
                    'group relative rounded-[16px] border border-rule-2 bg-paper-2 p-[24px] transition-all duration-300 hover:border-accent/50 hover:shadow-[0_20px_40px_-10px_rgba(0,0,0,0.4)]',
                    'hover:-translate-y-[2px]',
                  )}
                >
                  <div className="w-[44px] h-[44px] rounded-[12px] bg-accent/10 flex items-center justify-center mb-[16px] group-hover:bg-accent group-hover:text-accent-ink transition-colors">
                    <feature.icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-medium text-ink tracking-tight mb-[8px]">{feature.title}</h3>
                  <p className="text-sm text-ink-2 leading-snug">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── How it works ── */}
        <section className="py-[96px] relative">
          <div className="container">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-[40px] mb-[80px]">
              <div className="max-w-[46rem]">
                <h2 className="text-[var(--text-section)] font-display font-light tracking-display text-ink leading-tight mb-[16px]">
                  From recording to done.
                </h2>
                <p className="text-[var(--text-lead)] text-ink-2 leading-snug">
                  Upload a recording, and Meetiva handles the rest.
                </p>
              </div>
            </div>
            <div className="relative grid grid-cols-1 lg:grid-cols-4 gap-[32px]">
              <div className="absolute inset-y-0 left-[calc(50%-1px)] w-[2px] bg-rule-2 hidden lg:block" />
              {STEPS.map((step) => (
                <div key={step.n} className="relative z-10">
                  <div className="relative">
                    <div className={cn(
                      'w-[44px] h-[44px] rounded-full flex items-center justify-center mb-[12px] transition-colors duration-300',
                      'border border-rule-2 bg-paper-2 text-ink-2',
                      'group-hover:border-accent group-hover:bg-accent group-hover:text-accent-ink',
                    )}>
                      <span className="text-[var(--text-title)] font-display font-light tracking-display">
                        {step.n}
                      </span>
                    </div>
                  </div>
                  <h3 className="text-lg font-medium text-ink tracking-tight mb-[6px]">{step.title}</h3>
                  <p className="text-sm text-ink-2 leading-snug">{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Stats ── */}
        <section className="py-[96px] border-t border-rule relative overflow-hidden">
          <div className="absolute inset-0 bg-accent/3 -z-10 blur-[100px] rounded-full -translate-y-[50%]" />
          <div className="container">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-[32px]">
              {[
                { label: 'Meetings transcribed', value: '10K+' },
                { label: 'Action items tracked', value: '25K+' },
                { label: 'Avg. time saved', value: '5 hrs/wk' },
                { label: 'Languages supported', value: '40+' },
              ].map((stat) => (
                <div key={stat.label} className="flex flex-col gap-[4px]">
                  <span className="text-[var(--text-3xl)] font-display font-light tracking-display text-accent tabular-nums">
                    {stat.value}
                  </span>
                  <span className="text-sm text-ink-2">{stat.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="py-[96px] relative">
          <div className="container">
            <div className="relative rounded-[24px] border border-rule-2 bg-accent/10 p-[40px] lg:p-[64px] overflow-hidden">
              <div className="absolute top-[-20%] right-[-20%] w-[400px] h-[400px] rounded-full bg-accent/20 blur-[120px]" />
              <div className="relative z-10 max-w-[46rem]">
                <h2 className="text-[var(--text-section)] font-display font-light tracking-display text-ink leading-tight mb-[16px]">
                  Ready to stop taking notes?
                </h2>
                <p className="text-[var(--text-lead)] text-ink-2 leading-snug mb-[32px]">
                  Start free.
                </p>
                <p className="text-xs text-muted mb-[32px]">
                  Meetiva can make mistakes. Please check the result once generated.
                </p>
                <Button size="lg" className="w-full lg:w-auto bg-accent text-accent-ink hover:bg-accent-hi shadow-[0_0_30px_color-mix(in_oklab,var(--color-accent)_35%,transparent)]" onClick={() => navigate('/register')}>
                  Get started free
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
