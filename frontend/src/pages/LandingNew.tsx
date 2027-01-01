import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Play, FileText, Calendar, Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';

const Landing: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* NAV */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center text-primary-foreground text-sm font-medium">M</div>
            <span className="font-medium text-foreground text-lg">Meetiva</span>
          </div>
          <nav className="hidden md:flex items-center gap-6">
            <a href="#how-it-works" className="text-sm text-muted-foreground hover:text-foreground transition-colors">How it works</a>
            <a href="#pricing" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Pricing</a>
          </nav>
          <div className="flex items-center gap-3">
            <a href="/login" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Log in</a>
            <Button onClick={() => navigate('/register')}>Get started</Button>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section id="hero" className="relative py-16 sm:py-24 lg:py-32 px-4 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="font-display font-medium leading-tight text-3xl sm:text-4xl md:text-5xl lg:text-6xl mb-6">
            Meetings that turn into decisions
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground leading-relaxed mb-8 sm:mb-10 max-w-xl mx-auto">
            Meetiva records, transcribes, and extracts the signal from every meeting — summaries, tasks, and calendar sync — so nothing gets lost after the call ends.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button onClick={() => navigate('/register')} size="lg" className="w-full sm:w-auto">
              Start for free
            </Button>
            <Button variant="outline" onClick={() => navigate('#how-it-works')} size="lg" className="w-full sm:w-auto">
              <Play size={14} /> See how it works
            </Button>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="py-16 sm:py-24 border-t border-border px-4 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <h2 className="font-medium text-xl mb-12">From recording to action</h2>

          <div className="space-y-12 sm:space-y-16">
            <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-12">
              <div className="w-10 h-10 rounded-md bg-muted flex items-center justify-center shrink-0">
                <FileText size={20} className="text-muted-foreground" />
              </div>
              <div className="lg:w-1/2 sm:w-full">
                <h3 className="font-medium text-lg mb-4">Record or connect</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Drop a recording, paste a transcript, or connect your calendar. Meetiva handles the rest.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-12">
              <div className="w-10 h-10 rounded-md bg-muted flex items-center justify-center shrink-0">
                <Calendar size={20} className="text-muted-foreground" />
              </div>
              <div className="lg:w-1/2 sm:w-full">
                <h3 className="font-medium text-lg mb-4">Signal extracted automatically</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Summaries, decisions, tasks with owners, and due dates appear without templates or editing.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-12">
              <div className="w-10 h-10 rounded-md bg-muted flex items-center justify-center shrink-0">
                <Check size={20} className="text-muted-foreground" />
              </div>
              <div className="lg:w-1/2 sm:w-full">
                <h3 className="font-medium text-lg mb-4">Work keeps moving</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Tasks sync to your calendar and team workspace. Everyone knows what to do next.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="py-16 sm:py-24 border-t border-border px-4 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <div className="text-center mb-12">
            <h2 className="font-medium text-xl mb-4">Simple pricing</h2>
            <p className="text-muted-foreground">Start free. Upgrade when you're ready.</p>
          </div>

          <div className="space-y-6">
            <div className="border border-border rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-medium text-lg">Free</h3>
                  <p className="text-sm text-muted-foreground">For individuals getting started</p>
                </div>
                <span className="text-2xl font-medium">$0<span className="text-base text-muted-foreground">/mo</span></span>
              </div>
              <ul className="space-y-3 text-sm text-muted-foreground">
                <li>5 meetings per month</li>
                <li>AI summaries</li>
                <li>Task extraction</li>
                <li>Calendar sync</li>
              </ul>
              <Button variant="outline" className="w-full mt-6" onClick={() => navigate('/register')}>
                Get started
              </Button>
            </div>

            <div className="border border-border rounded-xl p-6 bg-muted/50">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-medium text-lg">Pro</h3>
                  <p className="text-sm text-muted-foreground">For professionals who run meetings</p>
                </div>
                <span className="text-2xl font-medium">$12<span className="text-base text-muted-foreground">/mo</span></span>
              </div>
              <ul className="space-y-3 text-sm text-muted-foreground">
                <li>Unlimited meetings</li>
                <li>Advanced analytics</li>
                <li>Team workspaces</li>
                <li>Priority support</li>
              </ul>
              <Button className="w-full mt-6" onClick={() => navigate('/register')}>
                Start free trial
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-border bg-background px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-6 mb-8 sm:mb-10">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center text-primary-foreground text-sm font-medium">M</div>
              <span className="font-medium text-foreground text-lg">Meetiva</span>
            </div>
            <p className="text-sm text-muted-foreground">The AI meeting workspace built for momentum.</p>
          </div>
          <div className="border-t border-border pt-6 sm:pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
            <span>© 2027 Meetiva, Inc.</span>
            <div className="flex items-center gap-4">
              <Link
                to="/privacy"
                className="text-xs font-medium hover:text-foreground transition-colors"
              >
                Privacy
              </Link>
              <Link
                to="/terms"
                className="text-xs font-medium hover:text-foreground transition-colors"
              >
                Terms
              </Link>
              <Link
                to="/security"
                className="text-xs font-medium hover:text-foreground transition-colors"
              >
                Security
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
