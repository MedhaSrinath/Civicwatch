import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { CivicLogo } from './CivicLogo';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!accountMenuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !accountMenuRef.current?.contains(event.target)) {
        setAccountMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountMenuOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [accountMenuOpen]);

  const handleLogout = () => {
    logout();
    navigate('/');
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
