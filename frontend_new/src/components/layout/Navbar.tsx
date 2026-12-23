import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FileText, Target, Layout, Settings, User, Plus, Menu, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { clearAccessToken, isAuthenticated } from '@/lib/auth';

type NavItem = {
  id: string;
  label: string;
  href: string;
  icon: React.ElementType;
};

const NAV: NavItem[] = [
  { id: 'meetings', label: 'Meetings', href: '/meetings', icon: FileText },
  { id: 'tasks', label: 'Tasks', href: '/tasks', icon: Target },
  { id: 'workspace', label: 'Workspace', href: '/workspace', icon: Layout },
  { id: 'settings', label: 'Settings', href: '/settings', icon: Settings },
];

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link
      to={item.href}
      className={cn(
        'flex items-center gap-2 px-3 py-3 text-ink-2 border-b-2 border-transparent',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
        active ? 'text-accent border-accent' : 'hover:text-ink',
      )}
      aria-current={active ? 'page' : undefined}
    >
      <item.icon size={16} strokeWidth={active ? 2.5 : 2} className="flex-shrink-0" aria-hidden="true" />
      {item.label}
    </Link>
  );
}

export function Navbar() {
  const location = useLocation();
  const [open, setOpen] = React.useState(false);
  const authed = isAuthenticated();

  const toggle = () => setOpen((o) => !o);
  const signOut = () => {
    clearAccessToken();
    setOpen(false);
    window.location.assign('/login');
  };

  const active = (href: string) => location.pathname === href;

  return (
    <nav className="fixed top-0 left-0 right-0 z-[300] bg-paper border-b border-rule shrink-0">
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" className="font-display tracking-display font-light text-ink text-xl">
          Meetiva
        </Link>

        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-6 text-sm">
            {NAV.map((item) => (
              <NavLink key={item.id} item={item} active={active(item.href)} />
            ))}
          </div>

          <div className="flex items-center gap-3">
            {authed ? (
              <>
                <button className="btn--ghost hidden sm:flex items-center gap-2 px-3 py-2 text-sm" aria-label="Account">
                  <User size={16} aria-hidden="true" />
                  <span className="hidden sm:inline">Account</span>
                </button>
                <Link to="#" className="btn" aria-label="New meeting">
                  <Plus size={16} className="mr-2" aria-hidden="true" />
                  New Meeting
                </Link>
              </>
            ) : (
              <>
                <Link to="/login" className="text-ink-2 hover:text-ink">
                  Sign in
                </Link>
                <Link to="/register" className="btn">
                  Register
                </Link>
              </>
            )}
            <button className="btn--ghost p-2 md:hidden" onClick={toggle} aria-label={open ? 'Close menu' : 'Open menu'}>
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </div>

      <div
        className={cn(
          'fixed inset-y-0 left-0 z-[300] w-[min(280px,85vw)] bg-paper border-r border-rule',
          'transform transition-transform duration-300 ease-out',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex items-center justify-between h-12 px-4 border-b border-rule-2 shrink-0">
          <span className="font-display tracking-display font-light text-ink text-xl">Meetiva</span>
          <button className="btn--ghost p-1.5" onClick={toggle} aria-label="Close menu">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <nav className="px-4 py-4 space-y-1">
          {NAV.map((item) => (
            <NavLink key={item.id} item={item} active={active(item.href)} />
          ))}
          {authed ? (
            <button
              onClick={signOut}
              className="flex w-full items-center gap-3 px-3 py-3 text-sm text-ink-2 border-l-2 border-transparent rounded-md hover:text-ink hover:bg-paper-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              Sign out
            </button>
          ) : (
            <>
              <Link to="/login" className="block px-3 py-3 text-sm text-ink-2 hover:text-ink">
                Sign in
              </Link>
              <Link to="/register" className="block px-3 py-3 text-sm text-ink-2 hover:text-ink">
                Register
              </Link>
            </>
          )}
        </nav>
      </div>

      {open && (
        <div className="fixed inset-0 z-[290] bg-ink/35 backdrop-blur-sm" onClick={toggle} aria-hidden="true" />
      )}
    </nav>
  );
}
