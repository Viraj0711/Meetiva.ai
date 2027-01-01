import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, ArrowLeft } from 'lucide-react';

const GRAD = '#5B3FD6';
const GRAD2 = '#8B5CF6';

const sections = [
  {
    title: '1. Encryption and Cryptography',
    items: [
      'All data at rest is encrypted using industry-standard encryption.',
      'All data in transit is encrypted using industry-standard encryption.',
      'OAuth tokens (e.g., Google Calendar) are encrypted at rest.',
      'Encryption keys are managed through a managed key service with rotation.',
    ],
  },
  {
    title: '2. Authentication and Access Control',
    items: [
      'Accounts are authenticated via secure token-based sessions (JWT access tokens with httpOnly refresh cookies).',
      'Role-based access controls (admin, editor, viewer) within each team or workspace.',
      'Optional password-based sign-in alongside Google Sign-In.',
      'Password reset flows use time-limited, single-use verification tokens.',
    ],
  },
  {
    title: '3. Data Storage and Infrastructure',
    items: [
      'Customer data is stored in MongoDB Atlas with access restricted by role-based permissions.',
      'Session and rate-limiting data is managed via Redis and is not used for long-term profiling.',
      'Infrastructure is hosted in India; access to production environments is restricted to authorized personnel.',
    ],
  },
  {
    title: '4. AI and Sub-Processor Security',
    items: [
      'Meeting content is transmitted to third-party AI providers (for transcription and analysis) only under contractual terms consistent with this policy.',
      'Sub-processors do not use your content to train their own general-purpose models beyond what is disclosed in our sub-processor agreements.',
      'A list of current sub-processors is available on request.',
    ],
  },
  {
    title: '5. Vulnerability Management',
    items: [
      'Dependencies are kept up to date and scanned for known vulnerabilities.',
      'The application and its dependencies are reviewed regularly for security issues.',
      'Reported security issues are triaged and addressed according to severity.',
    ],
  },
  {
    title: '6. Monitoring and Incident Response',
    items: [
      'Authentication failures, rate-limit events, and API access are logged for diagnostic and security purposes.',
      'Logs are retained for a limited period and access is restricted to authorized personnel.',
      'In the event of a security incident affecting customer data, affected users and relevant authorities will be notified as required by applicable law.',
    ],
  },
  {
    title: '7. Your Rights and Choices',
    items: [
      'Access, correct, or delete your personal data and meeting content.',
      'Export your data (e.g., summaries, action items).',
      'Revoke third-party integrations (e.g., Google Calendar) at any time in Settings.',
      'Request account deletion, which removes your content per our retention policy.',
    ],
  },
  {
    title: '8. Contact and Reporting',
    items: [
      'For security-related questions or to report a potential vulnerability, contact: security.meetiva.ai@gmail.com.',
      'We aim to acknowledge security reports within 3 business days and provide a timeline for remediation.',
    ],
  },
];

const SecurityPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-card/80 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-lg flex items-center justify-center text-white font-bold"
              style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}
            >
              M
            </div>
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

      <div className="max-w-4xl mx-auto px-6 py-10">
        <div className="rounded-xl border border-border bg-card p-8 lg:p-10">
          <div className="inline-flex items-center gap-2 rounded-lg border border-border bg-muted px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em]"
            style={{ color: GRAD }}>
            <ShieldCheck className="h-3.5 w-3.5" /> Security Overview
          </div>
          <h1 className="mt-6 text-4xl font-bold tracking-tight text-foreground md:text-5xl">
            Security built for a product that listens, summarizes, and acts.
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-muted-foreground">
            This page describes how Meetiva protects your meeting content, account data,
            and AI-generated outputs.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[
              ['Encryption at rest', 'Industry-standard'],
              ['Encryption in transit', 'Industry-standard'],
              ['Access control', 'Role-based'],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-border bg-muted p-4">
                <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">{label}</p>
                <p className="mt-2 text-sm font-semibold text-foreground">{value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 space-y-6">
          {sections.map((section, index) => (
            <div key={section.title} className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-start gap-4">
                <div
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-white"
                  style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}
                >
                  <Lock className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-4">
                    <h2 className="text-xl font-semibold text-foreground">{section.title}</h2>
                    <span
                      className="rounded-full border border-border bg-muted px-3 py-1 text-xs font-semibold"
                      style={{ color: GRAD }}
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="mt-4 space-y-3">
                    {section.items.map((item) => (
                      <div
                        key={item}
                        className="rounded-xl border border-border bg-muted p-4 text-sm leading-7 text-muted-foreground"
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 rounded-xl border border-border bg-card p-8">
          <h2 className="text-2xl font-semibold text-foreground">Report a Security Issue</h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            If you believe you have discovered a security vulnerability, please email us at
            security.meetiva.ai@gmail.com. Do not disclose the issue publicly until we have
            had an opportunity to investigate and remediate.
          </p>
          <Link
            to="/contact"
            className="mt-6 inline-flex text-sm font-semibold transition-colors"
            style={{ color: GRAD }}
          >
            Reach the team
          </Link>
        </div>
      </div>
    </div>
  );
};

export default SecurityPage;
