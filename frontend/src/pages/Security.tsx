import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Lock, ArrowLeft } from 'lucide-react';

const sections = [
  {
    title: '1. Encryption',
    items: [
      'All data at rest is encrypted using AES-256.',
      'All data in transit is encrypted using TLS 1.3.',
      'OAuth tokens (e.g., Google Calendar) are encrypted at rest.',
    ],
  },
  {
    title: '2. Authentication and Access Control',
    items: [
      'JWT-based sessions with httpOnly refresh tokens.',
      'Role-based access control (admin, editor, viewer) within teams.',
      'Multi-factor authentication support via Google OAuth.',
      'Session timeouts and automatic token rotation.',
    ],
  },
  {
    title: '3. Infrastructure Security',
    items: [
      'Hosted infrastructure with network-level firewalls and DDoS protection.',
      'Rate limiting to prevent brute-force and abuse.',
      'Regular dependency vulnerability scanning (CI gitleaks, CodeQL).',
      'Automated security updates for managed services.',
    ],
  },
  {
    title: '4. Data Handling',
    items: [
      'Meeting recordings, transcripts, and AI outputs stored in MongoDB Atlas with role-based access.',
      'Session and rate-limiting data managed via Redis, not used for long-term profiling.',
      'Data retention is user-controlled — delete meetings or your account at any time.',
      'We do not sell personal information or meeting content.',
    ],
  },
  {
    title: '5. Vulnerability Disclosure',
    items: [
      'Report security concerns to security.meetiva.ai@gmail.com.',
      'We acknowledge valid reports within 3 business days and work toward a fix or mitigation.',
      'No bounty program at this time, but we credit responsible reporters.',
    ],
  },
];

const SecurityPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground text-sm font-medium">M</div>
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-muted-foreground">Meetiva.ai</p>
              <p className="text-sm font-medium text-foreground">Security</p>
            </div>
          </Link>
          <Link
            to="/"
            className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to home
          </Link>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <div className="p-8 rounded-xl border border-border bg-card">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 px-4 py-2 text-xs font-medium uppercase tracking-[0.28em] text-muted-foreground">
            <Shield className="h-3.5 w-3.5" /> Security
          </div>
          <h1 className="mt-6 font-medium text-xl">Security built for trust.</h1>
          <p className="mt-4 max-w-2xl text-sm text-muted-foreground leading-relaxed">
            How Meetiva protects your meetings, transcripts, and account data.
          </p>
        </div>

        <div className="mt-8 space-y-6">
          {sections.map((section, index) => (
            <div key={section.title} className="p-6 rounded-xl border border-border bg-card">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0">
                  <Lock className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-medium text-sm text-foreground">{section.title}</h2>
                    <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="mt-3 space-y-2">
                    {section.items.map((item) => (
                      <div key={item} className="p-2 rounded-lg border border-border bg-muted/50 text-sm text-muted-foreground leading-relaxed mb-1">
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 p-6 rounded-xl border border-border bg-card">
          <h2 className="font-medium text-sm">Related</h2>
          <div className="mt-3 space-y-2">
            <Link
              to="/privacy"
              className="inline-flex items-center justify-between text-sm text-primary hover:underline px-4 py-2 rounded-lg border border-border bg-background hover:bg-muted"
            >
              <span>Privacy policy</span>
            </Link>
            <Link
              to="/terms"
              className="inline-flex items-center justify-between text-sm text-primary hover:underline px-4 py-2 rounded-lg border border-border bg-background hover:bg-muted"
            >
              <span>Terms & conditions</span>
            </Link>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            For security-related questions, contact security.meetiva.ai@gmail.com.
          </p>
        </div>
      </div>
    </div>
  );
};

export default SecurityPage;
