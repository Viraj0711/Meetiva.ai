import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Play, Check, Calendar, FileText } from 'lucide-react';
import { Card } from '@/components/ui/Card';

// Letter-by-letter stagger animation
const StaggerText: React.FC<{ text: string; className?: string; delay?: number }> = ({ text, className = '', delay = 0 }) => {
  const letters = text.split('');
  return (
    <span className={className}>
      {letters.map((char, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.4,
            delay: delay + i * 0.03,
            ease: [0.23, 1, 0.32, 1],
          }}
          className="inline-block"
        >
          {char === ' ' ? '\u00A0' : char}
        </motion.span>
      ))}
    </span>
  );
};

// Interactive button with press feedback
const InteractiveButton: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'outline';
  className?: string;
}> = ({ children, onClick, variant = 'primary', className = '' }) => {
  const [clicked, setClicked] = useState(false);

  const handleClick = () => {
    setClicked(true);
    setTimeout(() => setClicked(false), 400);
    onClick?.();
  };

  return (
    <motion.button
      onClick={handleClick}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.95 }}
      className={`relative overflow-hidden px-6 py-3 rounded-lg font-medium text-sm transition-colors ${
        variant === 'primary'
          ? 'bg-primary text-primary-foreground hover:bg-primary-hover'
          : 'border border-border bg-card text-foreground hover:bg-muted'
      } ${className}`}
    >
      <span className="relative z-10 flex items-center gap-2">{children}</span>
      {clicked && (
        <motion.span
          className="absolute inset-0 bg-primary/20"
          initial={{ scale: 0, opacity: 1 }}
          animate={{ scale: 2, opacity: 0 }}
          transition={{ duration: 0.4 }}
        />
      )}
    </motion.button>
  );
};

// Scroll-linked section reveal
const ScrollReveal: React.FC<{ children: React.ReactNode; className?: string; delay?: number }> = ({ children, className = '', delay = 0 }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40 }}
      animate={isVisible ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay, ease: [0.23, 1, 0.32, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

const Landing: React.FC = () => {
  const navigate = useNavigate();
  const { scrollYProgress } = useScroll();
  const heroY = useTransform(scrollYProgress, [0, 0.3], [0, -100]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.2], [1, 0]);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  // 12-column grid: max-w-6xl = 1152px
  // 3 font sizes: display (56px), heading (32px), body (16px)
  // 1 accent: primary (#7C3AED)

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* ── NAV ── */}
      <motion.header
        className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur-md"
        style={{ y: useTransform(scrollYProgress, [0, 0.1], [0, -20]) }}
      >
        <div className="mx-auto grid h-16 max-w-6xl grid-cols-12 items-center px-6">
          <div className="col-span-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-medium text-base">
              M
            </div>
            <span className="font-medium text-foreground text-lg">Meetiva</span>
          </div>
          <nav className="col-span-6 hidden md:flex items-center justify-center gap-8">
            {(['Features', 'Workflow', 'Pricing'] as const).map((l) => (
              <button
                key={l}
                onClick={() => scrollTo(l.toLowerCase())}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                {l}
              </button>
            ))}
          </nav>
          <div className="col-span-3 flex items-center justify-end gap-3">
            <button
              onClick={() => navigate('/login')}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Login
            </button>
            <InteractiveButton onClick={() => navigate('/register')}>
              Get started
            </InteractiveButton>
          </div>
        </div>
      </motion.header>

      {/* ── HERO ── */}
      <motion.section id="hero" className="relative py-32 lg:py-40" style={{ y: heroY, opacity: heroOpacity }}>
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid grid-cols-12">
            <div className="col-span-12 lg:col-span-10 lg:col-start-2 text-center">
              {/* 3 font sizes: display = 56px */}
              <h1 className="font-display font-medium leading-tight" style={{ fontSize: 'clamp(36px, 5vw, 56px)' }}>
                <StaggerText text="Every meeting becomes" />
                <br />
                <StaggerText text="a decision engine." delay={0.5} />
              </h1>
              <ScrollReveal className="mt-8" delay={0.8}>
                {/* body = 16px */}
                <p className="text-base text-muted-foreground leading-relaxed max-w-xl mx-auto">
                  Meetiva listens, extracts the signal, and hands your team summaries, tasks, and calendar sync — before you close the tab.
                </p>
              </ScrollReveal>
              <ScrollReveal className="mt-10 flex items-center gap-4 justify-center" delay={1}>
                <InteractiveButton onClick={() => navigate('/register')} variant="primary">
                  Start for free <ArrowRight size={16} />
                </InteractiveButton>
                <InteractiveButton onClick={() => scrollTo('workflow')} variant="outline">
                  <Play size={14} /> See how it works
                </InteractiveButton>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </motion.section>

      {/* ── FEATURES ── */}
      <section id="features" className="relative py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid grid-cols-12">
            <div className="col-span-12 lg:col-span-8 lg:col-start-3 text-center mb-16">
              <ScrollReveal>
                {/* heading = 32px */}
                <h2 className="font-display font-medium leading-tight" style={{ fontSize: 'clamp(28px, 3.5vw, 32px)' }}>
                  Everything your team needs,
                  <br />
                  extracted automatically.
                </h2>
                <p className="mt-4 text-base text-muted-foreground max-w-xl mx-auto">
                  Recordings become structured summaries. Conversations become tasks with owners and due dates.
                </p>
              </ScrollReveal>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-6">
            {[
              { icon: Check, title: 'Instant AI summaries', desc: 'Every recording becomes a structured summary in under 60 seconds. No editing. No templates. Just signal.', tags: ['Decisions captured', 'Context preserved', 'Shareable instantly'] },
              { icon: FileText, title: 'Task extraction', desc: 'Owners, due dates, and priorities surface automatically from the conversation.', tags: ['Assign owners', 'Set due dates', 'Priority ranking'] },
              { icon: Calendar, title: 'Calendar sync', desc: 'Follow-up events created automatically in Google or Outlook.', tags: ['Google Calendar', 'Outlook', 'Two-way sync'] },
            ].map((feature, i) => (
              <ScrollReveal key={feature.title} className="col-span-12 md:col-span-6 lg:col-span-4" delay={i * 0.15}>
                <Card className="p-6 h-full">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                    <feature.icon size={18} className="text-primary" />
                  </div>
                  <h3 className="font-medium text-foreground text-base mb-2">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-4">{feature.desc}</p>
                  <div className="flex gap-2 flex-wrap">
                    {feature.tags.map(t => (
                      <span key={t} className="px-3 py-1.5 rounded-md text-xs text-muted-foreground border border-border bg-muted/50">
                        {t}
                      </span>
                    ))}
                  </div>
                </Card>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Landing;