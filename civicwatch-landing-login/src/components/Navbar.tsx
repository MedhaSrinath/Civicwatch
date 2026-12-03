import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { CivicLogo } from './CivicLogo';
import API from '../services/api';
import type { NotificationItem } from '../types';
import toast from 'react-hot-toast';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationError, setNotificationError] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      setNotificationError(false);
      return;
    }

    let active = true;
    const fetchNotifications = async () => {
      try {
        const res = await API.get('/notifications');
        if (active) {
          setNotifications(res.data.notifications);
          setUnreadCount(res.data.unreadCount);
          setNotificationError(false);
        }
      } catch (error) {
        console.error('Failed to refresh notifications:', error);
        if (active) setNotificationError(true);
      }
    };

    void fetchNotifications();
    const intervalId = window.setInterval(fetchNotifications, 30_000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [user?._id]);

  useEffect(() => {
    if (!accountMenuOpen && !notificationsOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node) {
        if (!accountMenuRef.current?.contains(event.target)) setAccountMenuOpen(false);
        if (!notificationsRef.current?.contains(event.target)) setNotificationsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAccountMenuOpen(false);
        setNotificationsOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [accountMenuOpen, notificationsOpen]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleNotificationClick = async (notification: NotificationItem) => {
    if (notification.complaint?._id) {
      try {
        if (!notification.isRead) {
          await API.patch(`/notifications/${notification._id}/read`);
          setNotifications(current => current.map(item =>
            item._id === notification._id ? { ...item, isRead: true } : item
          ));
          setUnreadCount(count => Math.max(0, count - 1));
        }
        setNotificationsOpen(false);
        navigate(`/complaint/${notification.complaint._id}`);
      } catch (error) {
        console.error('Failed to open notification:', error);
        toast.error('Could not open this notification. Please try again.');
      }
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await API.patch('/notifications/read-all');
      setNotifications(current => current.map(item => ({ ...item, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Failed to mark notifications as read:', error);
      toast.error('Could not update notifications. Please try again.');
    }
  };

  const getDashboardPath = () => {
    if (!user) return '/';
    if (user.role === 'admin') return '/admin';
    if (user.role === 'officer') return '/officer';
    return '/dashboard';
  };

  const getMapPath = () => user?.role === 'officer' ? '/officer/map' : '/map';

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#D5D7D4] shadow-xs">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link to="/" style={{ textDecoration: 'none' }} className="hover:opacity-95 transition-opacity">
            <CivicLogo size="md" />
          </Link>
        </div>

        <div className="flex items-center gap-4">
          {user && (
            <nav className="hidden sm:flex items-center gap-1">
              <Link
                to={getDashboardPath()}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold tracking-wide transition-colors ${
                  location.pathname === getDashboardPath()
                    ? 'bg-[#12345B] text-white'
                    : 'text-[#66727A] hover:text-[#12345B] hover:bg-slate-100'
                }`}
                style={{ textDecoration: 'none' }}
              >
                Dashboard
              </Link>
              {user.role !== 'admin' && (
                <Link
                  to={getMapPath()}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold tracking-wide transition-colors ${
                    location.pathname === getMapPath()
                      ? 'bg-[#12345B] text-white'
                      : 'text-[#66727A] hover:text-[#12345B] hover:bg-slate-100'
                  }`}
                  style={{ textDecoration: 'none' }}
                >
                  Map
                </Link>
              )}
            </nav>
          )}
          {user ? (
            <>
            <div className="relative" ref={notificationsRef}>
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen(open => !open);
                  setAccountMenuOpen(false);
                }}
                aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
                aria-expanded={notificationsOpen}
                aria-controls="notifications-menu"
                className="relative w-9 h-9 rounded-lg flex items-center justify-center text-lg text-[#12345B] hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <span aria-hidden="true">🔔</span>
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[#C47A32] text-white text-[9px] font-bold flex items-center justify-center">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>
              {notificationsOpen && (
                <div
                  id="notifications-menu"
                  className="absolute right-0 top-full mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-[#D5D7D4] bg-white shadow-lg overflow-hidden"
                >
                  <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#E7E6E1]">
                    <h2 className="text-sm font-bold text-[#12345B]">Latest updates</h2>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="text-[11px] font-semibold text-[#66727A] hover:text-[#12345B] cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {notificationError ? (
                      <p className="px-4 py-8 text-center text-xs text-red-700">
                        Could not load updates. They’ll be retried automatically.
                      </p>
                    ) : notifications.length === 0 ? (
                      <p className="px-4 py-8 text-center text-xs text-[#8E9BAA]">You’re all caught up.</p>
                    ) : (
                      notifications.map(notification => (
                        <button
                          key={notification._id}
                          type="button"
                          onClick={() => void handleNotificationClick(notification)}
                          disabled={!notification.complaint?._id}
                          className={`w-full px-4 py-3 text-left border-b border-[#F0EFEC] last:border-b-0 hover:bg-[#F6F5F1] transition-colors cursor-pointer disabled:cursor-default ${
                            notification.isRead ? 'bg-white' : 'bg-[#12345B]/[0.035]'
                          }`}
                        >
                          <span className="flex items-start gap-2">
                            {!notification.isRead && <span className="mt-1.5 w-2 h-2 rounded-full bg-[#C47A32] shrink-0" />}
                            <span className="min-w-0 flex-1">
                              <span className="block text-xs font-bold text-[#12345B]">{notification.title}</span>
                              <span className="mt-0.5 block text-[11px] leading-relaxed text-[#66727A]">{notification.message}</span>
                              <span className="mt-1 block text-[10px] text-[#8E9BAA]">
                                {new Date(notification.createdAt).toLocaleString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  hour: 'numeric',
                                  minute: '2-digit'
                                })}
                                {notification.complaint?.complaintId && ` · ${notification.complaint.complaintId}`}
                              </span>
                            </span>
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                  <div className="px-4 py-2 border-t border-[#E7E6E1] text-[10px] text-[#8E9BAA]">
                    Updates refresh every 30 seconds.
                  </div>
                </div>
              )}
            </div>
            <div className="relative" ref={accountMenuRef}>
              <button
                type="button"
                onClick={() => setAccountMenuOpen(open => !open)}
                aria-label={`Account options for ${user.name}`}
                aria-expanded={accountMenuOpen}
                aria-controls="account-menu"
                className="flex items-center gap-2.5 rounded-lg bg-transparent text-left cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full bg-[#12345B] text-white text-xs font-bold flex items-center justify-center font-display shadow-sm">
                  {getInitials(user.name)}
                </div>
                <div className="hidden sm:block text-right">
                  <div className="text-xs font-bold text-[#12345B] leading-tight">{user.name}</div>
                </div>
                <span aria-hidden="true" className="text-xs text-[#66727A]">⌄</span>
              </button>
              {accountMenuOpen && (
                <div
                  id="account-menu"
                  className="absolute right-0 top-full mt-2 min-w-36 rounded-xl border border-[#D5D7D4] bg-white p-1.5 shadow-lg"
                >
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#66727A] hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="btn btn-secondary btn-sm text-xs font-semibold" style={{ textDecoration: 'none' }}>
                Sign In
              </Link>
              <Link to="/register" className="btn btn-saffron btn-sm glow-saffron text-xs font-bold" style={{ textDecoration: 'none' }}>
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
