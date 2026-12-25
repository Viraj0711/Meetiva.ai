import { Link } from 'react-router-dom';

const FOOTER_LINKS = [
  { label: 'Dashboard', href: '/dashboard' },
  { label: 'Tasks', href: '/tasks' },
  { label: 'Workspace', href: '/workspace' },
  { label: 'Settings', href: '/settings' },
];

export default function Footer() {
  return (
    <footer className="border-t border-rule bg-paper shrink-0">
      <div className="container">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 border-b border-rule-2 py-12">
          <div className="flex flex-col gap-2">
            <span className="font-display tracking-display font-light text-ink text-xl">Meetiva</span>
            <p className="text-muted text-sm">Meeting intelligence: transcripts, summaries, and action items.</p>
          </div>
          <nav className="flex flex-wrap gap-8 text-sm text-ink-2">
            {FOOTER_LINKS.map((link) => (
              <Link
                key={link.label}
                to={link.href}
                className="hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <p className="text-muted text-xs pt-6">
          © {new Date().getFullYear()} Meetiva Inc. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
