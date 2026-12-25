import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Layout, Target, Square, Settings, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';

type NavItem = {
  id: string;
  label: string;
  href: string;
  icon: React.ElementType;
};

const NAV: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', href: '/dashboard', icon: Layout },
  { id: 'tasks', label: 'Tasks', href: '/tasks', icon: Target },
  { id: 'workspace', label: 'Workspace', href: '/workspace', icon: Square },
  { id: 'settings', label: 'Settings', href: '/settings', icon: Settings },
];

export function Sidebar({ className }: { className?: string }) {
  const location = useLocation();
  const [collapsed, setCollapsed] = React.useState(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );

  React.useEffect(() => {
    const update = () => setCollapsed(window.innerWidth < 768);
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const active = (href: string) => location.pathname === href;

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-[300] flex flex-col border-r border-rule bg-paper',
        'transition-width duration-200 ease-out shrink-0',
        collapsed ? 'w-10' : 'w-20',
        className,
      )}
      aria-label="Main navigation"
    >
      <div className="flex items-center justify-between h-10 px-1.5 border-b border-rule-2 shrink-0">
        {!collapsed && (
          <span className="font-display tracking-display font-light text-ink text-sm leading-none">
            Meetiva
          </span>
        )}
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="flex-shrink-0 p-1.5 rounded-md hover:bg-paper-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-1.5 py-2 space-y-1 shrink-0" aria-label="Dashboard navigation">
        {NAV.map((item) => {
          const isActive = active(item.href);
          return (
            <Link
              key={item.id}
              to={item.href}
              className={cn(
                'flex items-center gap-3 px-2 py-2.5 rounded-md text-sm text-ink-2 border-l-2 border-transparent',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
                !collapsed && 'pl-3',
                isActive ? 'text-accent border-accent' : 'hover:text-ink hover:bg-paper-2',
              )}
              aria-current={isActive ? 'page' : undefined}
              title={collapsed ? item.label : undefined}
            >
              <item.icon size={collapsed ? 20 : 18} strokeWidth={isActive ? 2.5 : 2} className="flex-shrink-0" aria-hidden="true" />
              {!collapsed && item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
