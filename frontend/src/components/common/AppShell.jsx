import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Home,
  FilePlus2,
  ClipboardList,
  SearchCheck,
  ShieldCheck,
  Wrench,
  User,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { notificationApi } from '../../api/services';

export function AppShell({ children, title, subtitle, maxWidth = 'max-w-6xl' }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    notificationApi
      .unreadCount()
      .then((res) => {
        if (active && res?.success) setUnread(res.data?.count || 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user, location.pathname]);

  const navItems = [
    ...(user?.role === 'ADMIN'
      ? [
          { to: '/admin', label: 'Admin Console', icon: ShieldCheck },
          { to: '/complaints', label: 'Complaints', icon: ClipboardList },
        ]
      : user?.role === 'OFFICER'
      ? [
          { to: '/officer', label: 'Assigned Queue', icon: Wrench },
          { to: '/complaints', label: 'All Assigned', icon: ClipboardList },
        ]
      : [
          { to: '/dashboard', label: 'Dashboard', icon: Home },
          { to: '/report', label: 'Report Issue', icon: FilePlus2 },
          { to: '/complaints', label: 'My Complaints', icon: ClipboardList },
        ]),
    { to: '/track', label: 'Track Token', icon: SearchCheck },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-[100dvh] bg-[#f5f7fb] flex flex-col">
      {/* Top Bar matching Ref #2 brand header */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200/80 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to={user ? (user.role === 'ADMIN' ? '/admin' : user.role === 'OFFICER' ? '/officer' : '/dashboard') : '/'} className="flex items-center gap-2.5 shrink-0">
            <BrandLogo variant="square" size={36} />
            <div className="leading-tight">
              <div className="font-bold text-[15px] text-slate-900 tracking-tight">CivicLens AI</div>
              <div className="text-[11px] text-slate-500">See it. Snap it. Fix it.</div>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to || (item.to !== '/' && location.pathname.startsWith(item.to + '/'));
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-medium transition ${
                    active
                      ? 'bg-[#3668D6]/10 text-[#1D56C7]'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {user ? (
              <>
                <Link
                  to="/notifications"
                  className="relative p-2 rounded-full text-slate-600 hover:bg-slate-100 transition"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unread > 0 && (
                    <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#FFA93A] text-white text-[10px] font-bold flex items-center justify-center">
                      {unread > 9 ? '9+' : unread}
                    </span>
                  )}
                </Link>
                <Link
                  to="/profile"
                  className="hidden sm:inline-flex items-center gap-2 pl-2 pr-3 py-1 rounded-full border border-slate-200 hover:border-[#3668D6]/40 transition"
                >
                  <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#3668D6] to-[#14D0B0] text-white text-xs font-bold flex items-center justify-center">
                    {user.fullName?.charAt(0)?.toUpperCase() || 'U'}
                  </span>
                  <div className="leading-tight text-left">
                    <div className="text-xs font-semibold text-slate-800 max-w-[110px] truncate">{user.fullName}</div>
                    <div className="text-[10px] text-slate-500 uppercase tracking-wide">{user.role}</div>
                  </div>
                </Link>
                <button
                  onClick={handleLogout}
                  className="hidden sm:inline-flex p-2 rounded-full text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition"
                  title="Logout"
                  aria-label="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="px-4 py-1.5 rounded-full bg-[#14D0B0] text-white text-sm font-semibold hover:bg-[#10B69A] transition"
              >
                Sign In
              </Link>
            )}
            <button
              onClick={() => setMobileOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="md:hidden border-t border-slate-100 bg-white px-4 py-3 space-y-1 shadow-lg">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Icon className="w-4 h-4 text-[#3668D6]" />
                  {item.label}
                </Link>
              );
            })}
            {user && (
              <>
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  <User className="w-4 h-4 text-[#3668D6]" />
                  Profile ({user.role})
                </Link>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    handleLogout();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </>
            )}
          </div>
        )}
      </header>

      <main className={`flex-1 w-full ${maxWidth} mx-auto px-4 sm:px-6 py-6 ${user ? 'pb-24 md:pb-6' : ''}`}>
        {(title || subtitle) && (
          <div className="mb-6">
            {title && <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">{title}</h1>}
            {subtitle && <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
        )}
        {children}
      </main>

      {/* Mobile Bottom Navigation Bar (visible on mobile/tablet < md) */}
      {user && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] flex items-center justify-around shadow-[0_-4px_16px_rgba(0,0,0,0.06)]"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              location.pathname === item.to ||
              (item.to !== '/' && location.pathname.startsWith(item.to + '/'));
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-semibold transition ${
                  active ? 'text-[#1D56C7]' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'text-[#1D56C7]' : ''}`} />
                <span className="truncate max-w-[68px]">{item.label}</span>
              </Link>
            );
          })}
          <Link
            to="/profile"
            className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-semibold transition ${
              location.pathname === '/profile' ? 'text-[#1D56C7]' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <User className="w-5 h-5" />
            <span>Profile</span>
          </Link>
        </nav>
      )}
    </div>
  );
}

