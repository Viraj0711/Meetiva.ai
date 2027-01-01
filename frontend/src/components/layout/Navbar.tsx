import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, LogOut, ChevronDown, Building2, User, Settings, Zap, Menu, Sun, Moon } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { logout, setUser } from '@/store/slices/authSlice';
import { setTheme } from '@/store/slices/uiSlice';
import { notificationService, type Notification } from '@/services/notification.service';
import { authService } from '@/services';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { acceptInvitation, declineInvitation } from '@/services/teams.service';
import { toast } from 'sonner';

interface TopBarProps {
  onToggleSidebar: () => void;
}

const TopBar: React.FC<TopBarProps> = ({ onToggleSidebar }) => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [declining, setDeclining] = useState<Set<string>>(new Set());
  const theme = useAppSelector((state) => state.ui.theme);

  const workspaceRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (workspaceRef.current && !workspaceRef.current.contains(e.target as Node)) {
        setWorkspaceOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Fetch notifications
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const res = await notificationService.getNotifications(1, 5);
        setNotifications(res.data);
        setUnreadCount(res.data.filter((n) => !n.isRead).length);
        // Celebration popup fires on approval, for both registered and
        // non-registered users (see teams approve endpoint).
        const approved = res.data.find(
          (n) => !n.isRead && n.title === 'Team membership approved'
        );
        if (approved) {
          toast.success(approved.message || "You're now part of the team.");
        }
      } catch {
        // silently ignore
      }
    };
    fetchNotifications();
  }, []);

  const isCorporate = user?.accountType === 'corporate' && user?.organizationId;
  const hasEnterpriseProfile = user?.hasEnterpriseProfile === true;

  const workspaceInfo = isCorporate
    ? { name: user?.name || 'Organization', subtitle: `${user?.orgRole || 'member'} · Enterprise`, icon: <Building2 size={14} /> }
    : { name: user?.name || 'Personal Account', subtitle: user?.subscriptionTier === 'FREE' ? 'Free Plan' : `${user?.subscriptionTier} Plan`, icon: <User size={14} /> };

  const handleProfileSwitch = async (profile: 'self' | 'corporate') => {
    try {
      const result = await authService.switchProfile(profile);
      if (user) {
        dispatch(setUser({
          ...user,
          accountType: result.accountType as 'self' | 'corporate',
          subscriptionTier: result.subscriptionTier as any,
        }));
      }
      setWorkspaceOpen(false);
    } catch {
      // silently ignore
    }
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch {
      // silently ignore
    }
  };

  return (
    <header
      className="h-14 flex-shrink-0 border-b border-border px-4 md:px-6 flex items-center justify-between relative z-40"
      style={{
        background: 'var(--background)',
      }}
    >
      {/* Left: Mobile menu button + Workspace Selector + Upgrade Button */}
      <div className="flex items-center gap-3">
        {/* Mobile menu button */}
        <Button
          variant="ghost"
          size="sm"
          className="md:hidden"
          onClick={onToggleSidebar}
          aria-label="Open menu"
        >
          <Menu size={20} />
        </Button>

        <div className="relative" ref={workspaceRef}>
          <Button
            variant="ghost"
            size="sm"
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl hidden sm:flex"
            onClick={() => setWorkspaceOpen(!workspaceOpen)}
            aria-expanded={workspaceOpen}
            aria-haspopup="true"
          >
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-primary-foreground flex-shrink-0"
              style={{ background: 'var(--primary)' }}>
              {workspaceInfo.icon}
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-xs font-semibold text-foreground truncate max-w-[120px]">{workspaceInfo.name}</div>
              <div className="text-[10px] text-muted-foreground truncate">{workspaceInfo.subtitle}</div>
            </div>
            <ChevronDown size={12} className={`hidden sm:block transition-transform ${workspaceOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
          </Button>

          {workspaceOpen && (
            <div className="absolute left-0 mt-1 w-64 bg-card rounded-xl border border-border overflow-hidden z-[60] animate-scale-in">
              <div className="p-2">
                <div className="px-3 py-2 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Workspace</div>
                <button
                  onClick={() => setWorkspaceOpen(false)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-muted rounded-lg transition-colors"
                >
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-primary-foreground flex-shrink-0"
                    style={{ background: 'var(--primary)' }}>
                    {workspaceInfo.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-foreground truncate">{workspaceInfo.name}</div>
                    <div className="text-[10px] text-muted-foreground truncate">{workspaceInfo.subtitle}</div>
                  </div>
                </button>

                {/* Profile switcher — only shown if user has both profiles */}
                {hasEnterpriseProfile && (
                  <>
                    <div className="mx-3 my-1 border-t border-border" />
                    <div className="px-3 py-1 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Switch Profile</div>
                    <button
                      onClick={() => handleProfileSwitch('self')}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 text-left rounded-lg transition-colors ${!isCorporate ? 'bg-muted' : 'hover:bg-muted'}`}
                    >
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-primary-foreground flex-shrink-0"
                        style={{ background: 'var(--primary)' }}>
                        <User size={14} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-foreground truncate">Individual</div>
                        <div className="text-[10px] text-muted-foreground truncate">Personal account</div>
                      </div>
                      {!isCorporate && <span className="text-[10px] font-bold text-primary">Active</span>}
                    </button>
                    <button
                      onClick={() => handleProfileSwitch('corporate')}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 text-left rounded-lg transition-colors ${isCorporate ? 'bg-muted' : 'hover:bg-muted'}`}
                    >
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-primary-foreground flex-shrink-0"
                        style={{ background: 'var(--primary)' }}>
                        <Building2 size={14} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-foreground truncate">Enterprise</div>
                        <div className="text-[10px] text-muted-foreground truncate">Organization profile</div>
                      </div>
                      {isCorporate && <span className="text-[10px] font-bold text-primary">Active</span>}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Upgrade Subscription Button */}
        <Button
          onClick={() => navigate('/dashboard/upgrade')}
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all"
          style={{
            background: 'var(--primary)',
            color: 'var(--primary-foreground)',
          }}
        >
          <Zap size={14} />
          Upgrade
        </Button>
      </div>

      {/* Right: Notifications, Settings, Profile, Logout */}
      <div className="flex items-center gap-2">
        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowNotifications(!showNotifications)}
            aria-expanded={showNotifications}
            aria-haspopup="true"
            aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
          >
            <Bell size={18} aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-accent text-accent-foreground text-[9px] font-bold flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Button>

          {showNotifications && (
            <div className="absolute right-0 mt-1 w-80 bg-card rounded-xl border border-border overflow-hidden z-[60] animate-scale-in">
              <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground">Notifications</span>
                {unreadCount > 0 && (
                  <span className="text-[10px] font-semibold text-accent">{unreadCount} unread</span>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-sm text-muted-foreground">No notifications yet</div>
                ) : (
                  notifications.map((n) => {
                    const isInvite = !!n.teamInvitationId;
                    const isDeclining = declining.has(n.id);
                    const handleAccept = async () => {
                      if (!n.teamInvitationId) return;
                      try {
                        await acceptInvitation(n.teamInvitationId);
                        setNotifications(prev => prev.filter(x => x.id !== n.id));
                        setUnreadCount(prev => Math.max(0, prev - 1));
                        toast.success('Invitation accepted.');
                      } catch (err) {
                        const e = err as { message?: string };
                        toast.error(e?.message || 'Failed to accept invitation.');
                      }
                    };
                    const handleDecline = async () => {
                      if (!n.teamInvitationId) return;
                      setDeclining(prev => new Set([...prev, n.id]));
                      try {
                        await declineInvitation(n.teamInvitationId);
                        setNotifications(prev => prev.filter(x => x.id !== n.id));
                        setUnreadCount(prev => Math.max(0, prev - 1));
                        toast.success('Invitation declined.');
                      } catch (err) {
                        const e = err as { message?: string };
                        toast.error(e?.message || 'Failed to decline invitation.');
                      } finally {
                        setDeclining(prev => {
                          const next = new Set(prev);
                          next.delete(n.id);
                          return next;
                        });
                      }
                    };
                    return (
                      <button
                        key={n.id}
                        onClick={() => handleMarkAsRead(n.id)}
                        className={`w-full text-left px-4 py-3 border-b border-border last:border-0 hover:bg-muted transition-colors ${!n.isRead ? 'bg-primary/5' : ''}`}
                      >
                        <div className="flex items-start gap-2">
                          {!n.isRead && <div className="w-2 h-2 rounded-full bg-accent mt-1.5 flex-shrink-0" aria-hidden="true" />}
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-foreground truncate">{n.title}</p>
                            <p className="text-[11px] text-muted-foreground truncate mt-0.5">{n.message}</p>
                            {isInvite && (
                              <div className="mt-2 flex gap-2">
                                <button
                                  onClick={(e) => { e.stopPropagation(); handleAccept(); }}
                                  disabled={isDeclining}
                                  className="flex-1 py-1 px-2 rounded text-xs font-semibold border border-primary text-primary hover:bg-primary/10 transition-colors"
                                >
                                  Accept
                                </button>
                                <button
                                  onClick={(e) => { e.stopPropagation(); handleDecline(); }}
                                  disabled={isDeclining}
                                  className="flex-1 py-1 px-2 rounded text-xs font-semibold border border-destructive text-destructive hover:bg-destructive/10 transition-colors"
                                >
                                  Decline
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
              <div className="px-4 py-2 border-t border-border">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full"
                  onClick={() => { navigate('/dashboard/settings'); setShowNotifications(false); }}
                >
                  View all notifications
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Settings */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/dashboard/settings')}
          className="hidden sm:flex"
          aria-label="Settings"
        >
          <Settings size={18} />
        </Button>

        {/* Theme toggle */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            const next = theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light';
            dispatch(setTheme(next));
          }}
          className="hidden sm:flex"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </Button>

        {/* User Menu / Logout */}
        <div className="relative">
          <Button
            variant="ghost"
            size="sm"
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl"
            onClick={() => dispatch(logout())}
            aria-label="Logout"
          >
            <Avatar name={user?.name || 'User'} size="xs" />
            <span className="hidden sm:inline text-xs font-medium text-muted-foreground hover:text-foreground">Logout</span>
            <LogOut size={16} className="hidden sm:block" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </header>
  );
};

export default TopBar;