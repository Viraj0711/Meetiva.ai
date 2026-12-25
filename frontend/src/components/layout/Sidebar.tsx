import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Home, Users, FileText, ScrollText, Target, BarChart2,
  Upload, Layout, Menu, X,
} from 'lucide-react';
import { useAppSelector } from '@/store/hooks';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';

const NAV = [
  { id: 'home',       label: 'Dashboard',   icon: Home,        path: '/dashboard' },
  { id: 'teams',      label: 'Teams',       icon: Users,       path: '/dashboard/teams' },
  { id: 'meetings',   label: 'Meetings',    icon: FileText,    path: '/dashboard/meetings' },
  { id: 'minutes',    label: 'Minutes',     icon: ScrollText,  path: '/dashboard/minutes' },
  { id: 'actions',    label: 'Tasks',       icon: Target,      path: '/dashboard/tasks' },
  { id: 'analytics', label: 'Analytics',    icon: BarChart2,   path: '/dashboard/analytics' },
  { id: 'upload',     label: 'Upload',      icon: Upload,      path: '/dashboard/upload' },
  { id: 'workspaces', label: 'Workspaces',  icon: Layout,      path: '/dashboard/workspace' },
];

interface SidebarProps {
  open: boolean;
  onToggle: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ open, onToggle }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = React.useState(false);

  const user = useAppSelector((state) => state.auth.user);
  const isActive = (path: string) => location.pathname === path;
  const navTo = (path: string) => {
    navigate(path);
    // On mobile, close drawer after navigation
    if (window.innerWidth < 768 && open) {
      onToggle();
    }
  };

  return (
    <>
      {/* Mobile Overlay */}
      {open && window.innerWidth < 768 && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
          onClick={onToggle}
          aria-hidden="true"
        />
      )}

      <aside
        className={`
          fixed top-0 left-0 z-50 h-screen flex flex-col overflow-hidden transition-all duration-300 ease-out
          border-r border-border bg-card
          ${window.innerWidth < 768
            ? (open ? 'w-[min(280px,85vw)] translate-x-0' : '-translate-full')
            : (collapsed ? 'w-16 md:w-16' : 'w-64 md:w-64')}
        `}
        aria-label="Main navigation"
      >
        <div className="relative flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between h-14 px-4 border-b border-border">
            <div className="flex items-center gap-3 min-w-0">
              {!collapsed && (
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-primary-foreground font-display font-bold text-lg"
                    style={{ background: 'linear-gradient(135deg, var(--primary), var(--secondary))' }}>
                    M
                  </div>
                  <span className="font-display font-bold text-foreground text-xl tracking-tight">Meetiva</span>
                  <span className="text-[10px] text-muted-foreground font-medium px-1.5 py-0.5 rounded-full bg-primary/10">AI</span>
                </div>
              )}
              {collapsed && (
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-primary-foreground font-display font-bold text-lg mx-auto"
                  style={{ background: 'linear-gradient(135deg, var(--primary), var(--secondary))' }}>
                  M
                </div>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCollapsed(!collapsed)}
              className="md:hidden"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <Menu size={18} /> : <X size={18} />}
            </Button>
          </div>

          {/* Navigation */}
          <nav className="relative flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Sidebar navigation">
            {NAV.map((item) => {
              const active = isActive(item.path);
              return (
                <button
                  key={item.id}
                  onClick={() => navTo(item.path)}
                  className={`
                    relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium
                    transition-all duration-150 ease-out cursor-pointer overflow-hidden
                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2
                    ${active
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'}
                    ${collapsed ? 'justify-center px-0' : ''}
                  `}
                  style={{
                    color: active ? 'var(--primary)' : undefined,
                    fontWeight: active ? 600 : 500,
                  }}
                  aria-current={active ? 'page' : undefined}
                  title={collapsed ? item.label : undefined}
                >
                  {active && !collapsed && (
                    <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-primary" />
                  )}
                  <item.icon
                    size={collapsed ? 20 : 18}
                    strokeWidth={active ? 2.5 : 2}
                    className="flex-shrink-0"
                    aria-hidden="true"
                  />
                  {!collapsed && (
                    <span className="truncate" style={{ color: active ? 'var(--foreground)' : undefined }}>
                      {item.label}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Profile section at bottom */}
          <div className="p-3 border-t border-border">
            {collapsed ? (
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-center px-0"
                onClick={() => navTo('/dashboard/profile')}
                aria-label="Profile"
              >
                <Avatar name={user?.name || 'User'} size="sm" />
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start gap-3"
                onClick={() => navTo('/dashboard/profile')}
              >
                <Avatar name={user?.name || 'User'} size="sm" />
                <div className="flex-1 min-w-0 text-left">
                  <div className="text-sm font-semibold text-foreground truncate">{user?.name || 'User'}</div>
                  <div className="text-xs text-muted-foreground truncate">{user?.email || ''}</div>
                </div>
              </Button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
