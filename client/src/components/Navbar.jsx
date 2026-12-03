import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Menu,
  X,
  Bell,
  LogOut,
  User,
  MapPin,
  FilePlus2,
  Search,
  LayoutDashboard,
  CheckCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function Navbar() {
  const { user, unreadCount, setUnreadCount, logout, getDashboardPath } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [recentNotifs, setRecentNotifs] = useState([]);
  const notifRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleNotifDropdown = async () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next && user) {
      try {
        const { data } = await api.get('/notifications');
        setRecentNotifs((data.notifications || []).slice(0, 6));
        setUnreadCount(data.unreadCount || 0);
      } catch {
        // ignore
      }
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setRecentNotifs((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition ${
      isActive ? 'bg-navy-800 text-white' : 'text-slate-700 hover:bg-slate-100 hover:text-navy-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="bg-navy-900 px-4 py-1.5 text-xs text-slate-200">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <span className="font-medium tracking-wide">
            Official Municipal Citizen Grievance & Public Infrastructure Portal
          </span>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-teal-300">
              Transparent Rule-Based Civic Resolution
            </span>
            <Link to="/admin/login" className="text-slate-300 hover:text-white underline-offset-2 hover:underline">
              Admin Portal
            </Link>
          </div>
        </div>
      </div>

      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-navy-800 to-teal-600 text-white shadow-sm">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <span className="block text-lg font-extrabold tracking-tight text-navy-900 leading-none">
              Civic<span className="text-teal-600">Lens</span>
            </span>
            <span className="text-[11px] font-medium text-slate-500">Smart Public Platform</span>
          </div>
        </Link>

        <div className="hidden lg:flex items-center gap-1">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/map" className={navLinkClass}>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4" /> Complaint Map
            </span>
          </NavLink>
          <NavLink to="/track" className={navLinkClass}>
            <span className="inline-flex items-center gap-1.5">
              <Search className="h-4 w-4" /> Track Status
            </span>
          </NavLink>
          <NavLink to="/report" className={navLinkClass}>
            <span className="inline-flex items-center gap-1.5">
              <FilePlus2 className="h-4 w-4" /> Report Issue
            </span>
          </NavLink>
          <NavLink to="/about" className={navLinkClass}>
            About & Contact
          </NavLink>
        </div>

        <div className="hidden lg:flex items-center gap-3">
          {user ? (
            <>
              <div className="relative" ref={notifRef}>
                <button
                  onClick={toggleNotifDropdown}
                  className="relative rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 transition"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-teal-600 px-1 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white shadow-xl z-50 overflow-hidden">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
                      <span className="text-xs font-bold text-navy-900">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          onClick={handleMarkAllRead}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline"
                        >
                          <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                      {recentNotifs.length === 0 ? (
                        <p className="p-4 text-center text-xs text-slate-500">No notifications yet.</p>
                      ) : (
                        recentNotifs.map((n) => (
                          <Link
                            key={n._id}
                            to={`/track/${n.complaintCode}`}
                            onClick={() => setNotifOpen(false)}
                            className={`block px-4 py-2.5 hover:bg-slate-50 transition ${
                              !n.isRead ? 'bg-teal-50/40' : ''
                            }`}
                          >
                            <p className="text-xs font-bold text-navy-900">{n.title}</p>
                            <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">{n.message}</p>
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <Link
                to={getDashboardPath()}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-navy-800 hover:bg-slate-100 transition"
              >
                <LayoutDashboard className="h-4 w-4 text-teal-600" />
                <span>
                  {user.role === 'admin'
                    ? 'Admin Console'
                    : user.role === 'staff'
                    ? 'Staff Portal'
                    : 'Dashboard'}
                </span>
              </Link>
              <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
                <div className="text-right">
                  <p className="text-xs font-semibold text-slate-800 leading-tight">{user.name}</p>
                  <p className="text-[11px] uppercase tracking-wider text-teal-700 font-semibold">
                    {user.role}
                  </p>
                </div>
                <button
                  onClick={handleLogout}
                  title="Log Out"
                  className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 transition"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/auth" className="civic-btn-outline py-2">
                <User className="h-4 w-4" /> Sign In
              </Link>
              <Link to="/report" className="civic-btn-teal py-2">
                Report Issue
              </Link>
            </div>
          )}
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 space-y-2 lg:hidden">
          <NavLink to="/" end className={navLinkClass} onClick={() => setMobileOpen(false)}>
            <span className="block">Home</span>
          </NavLink>
          <NavLink to="/map" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            <span className="block">Public Complaint Map</span>
          </NavLink>
          <NavLink to="/track" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            <span className="block">Track Complaint</span>
          </NavLink>
          <NavLink to="/report" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            <span className="block">Report an Issue</span>
          </NavLink>
          <NavLink to="/about" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            <span className="block">About & Contact</span>
          </NavLink>
          <div className="border-t border-slate-200 pt-3 mt-3">
            {user ? (
              <div className="space-y-2">
                <Link
                  to={getDashboardPath()}
                  onClick={() => setMobileOpen(false)}
                  className="civic-btn-primary w-full justify-between"
                >
                  <span className="flex items-center gap-2">
                    <Bell className="h-4 w-4" /> Go to {user.role.toUpperCase()} Dashboard
                  </span>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-teal-500 px-2 py-0.5 text-xs">
                      {unreadCount}
                    </span>
                  )}
                </Link>
                <button onClick={handleLogout} className="civic-btn-outline w-full text-red-600">
                  <LogOut className="h-4 w-4" /> Log Out ({user.name})
                </button>
              </div>
            ) : (
              <Link
                to="/auth"
                onClick={() => setMobileOpen(false)}
                className="civic-btn-primary w-full"
              >
                Citizen & Staff Sign In
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
