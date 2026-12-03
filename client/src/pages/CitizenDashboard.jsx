import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Bell,
  FilePlus2,
  Clock,
  Activity,
  CheckCircle2,
  ThumbsUp,
  ExternalLink,
  CheckCheck,
  UserCog,
  Search,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import ProfileSettingsPanel from '../components/ProfileSettingsPanel';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';
import { StatCardsSkeleton, TableSkeleton } from '../components/SkeletonLoader';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function CitizenDashboard() {
  const { user, unreadCount, setUnreadCount } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('overview');
  const [complaints, setComplaints] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [compRes, notifRes] = await Promise.all([
        api.get('/complaints?mine=true'),
        api.get('/notifications'),
      ]);
      setComplaints(compRes.data.complaints || []);
      setNotifications(notifRes.data.notifications || []);
      setUnreadCount(notifRes.data.unreadCount || 0);
    } catch {
      toast.error('Failed to load your dashboard records.');
    } finally {
      setLoading(false);
    }
  }, [setUnreadCount, toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const markAsRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
      toast.info('Notification marked as read.');
    } catch {
      // ignore
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success('All notifications marked as read.');
    } catch {
      // ignore
    }
  };

  const totalCount = complaints.length;
  const pendingCount = complaints.filter((c) =>
    ['Submitted', 'Under Review', 'Assigned'].includes(c.status)
  ).length;
  const inProgressCount = complaints.filter((c) => c.status === 'In Progress').length;
  const resolvedCount = complaints.filter((c) => ['Resolved', 'Closed'].includes(c.status)).length;

  const filteredComplaints = complaints
    .filter((c) => {
      if (statusFilter === 'Pending')
        return ['Submitted', 'Under Review', 'Assigned'].includes(c.status);
      if (statusFilter === 'Resolved') return ['Resolved', 'Closed'].includes(c.status);
      if (statusFilter !== 'All') return c.status === statusFilter;
      return true;
    })
    .filter((c) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        c.complaintId?.toLowerCase().includes(q) ||
        c.title?.toLowerCase().includes(q) ||
        c.location?.address?.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'upvotes') return (b.upvoteCount || 0) - (a.upvoteCount || 0);
      if (sortBy === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

  const navItems = [
    { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
    { id: 'complaints', label: 'My Complaints', icon: FileText, badge: totalCount },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { id: 'profile', label: 'Profile & Activity', icon: UserCog },
  ];

  return (
    <DashboardLayout
      title="Citizen Portal"
      subtitle={`Welcome back, ${user?.name}`}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">
            {activeTab === 'overview' && 'My Civic Dashboard'}
            {activeTab === 'complaints' && 'Submitted Complaints History'}
            {activeTab === 'notifications' && 'Status Notifications'}
            {activeTab === 'profile' && 'Profile, Security & Activity'}
          </h1>
          <p className="text-sm text-slate-600">
            Track your reported neighborhood issues, manage your profile, and review activity history.
          </p>
        </div>
        <Link to="/report" className="civic-btn-teal shrink-0">
          <FilePlus2 className="h-4 w-4" /> Quick Report Issue
        </Link>
      </div>

      {/* Stat Cards */}
      {loading ? (
        <div className="mb-8">
          <StatCardsSkeleton count={4} />
        </div>
      ) : (
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="civic-card p-5 border-l-4 border-l-navy-800">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-bold uppercase">Total Submitted</span>
              <FileText className="h-5 w-5 text-navy-700" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-navy-900">{totalCount}</p>
          </div>
          <div className="civic-card p-5 border-l-4 border-l-amber-500">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-bold uppercase">Pending / Assigned</span>
              <Clock className="h-5 w-5 text-amber-600" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-amber-700">{pendingCount}</p>
          </div>
          <div className="civic-card p-5 border-l-4 border-l-teal-600">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-bold uppercase">In Progress</span>
              <Activity className="h-5 w-5 text-teal-600" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-teal-700">{inProgressCount}</p>
          </div>
          <div className="civic-card p-5 border-l-4 border-l-emerald-600">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-bold uppercase">Resolved / Closed</span>
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-emerald-700">{resolvedCount}</p>
          </div>
        </div>
      )}

      {loading ? (
        <TableSkeleton rows={4} />
      ) : (
        <>
          {(activeTab === 'overview' || activeTab === 'complaints') && (
            <div className="civic-card overflow-hidden">
              <div className="flex flex-col gap-3 border-b border-slate-200 p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <h2 className="text-base font-bold text-navy-900">
                    {activeTab === 'overview' ? 'Recent Complaint Activity' : 'All My Complaints'}
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {['All', 'Pending', 'In Progress', 'Resolved'].map((f) => (
                      <button
                        key={f}
                        onClick={() => setStatusFilter(f)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          statusFilter === f
                            ? 'bg-navy-800 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <div className="relative sm:col-span-2">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by Complaint ID, title, or address..."
                      className="civic-input pl-9 py-2"
                    />
                  </div>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="civic-input py-2"
                  >
                    <option value="newest">Sort: Newest First</option>
                    <option value="oldest">Sort: Oldest First</option>
                    <option value="upvotes">Sort: Most Upvotes</option>
                  </select>
                </div>
              </div>

              {filteredComplaints.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <p className="text-sm text-slate-500">No complaints match this filter.</p>
                  <Link to="/report" className="civic-btn-teal inline-flex">
                    <FilePlus2 className="h-4 w-4" /> Report Your First Issue
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {filteredComplaints.map((c) => (
                    <div
                      key={c._id}
                      className="flex flex-col gap-3 p-5 hover:bg-slate-50/70 transition sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-navy-800 px-2 py-0.5 font-mono text-xs font-bold text-white">
                            {c.complaintId}
                          </span>
                          <StatusBadge status={c.status} />
                          <PriorityBadge priority={c.priority} />
                        </div>
                        <h3 className="text-sm font-bold text-slate-900">{c.title}</h3>
                        <p className="text-xs text-slate-500">
                          {c.category} • {c.location?.address} • Submitted{' '}
                          {new Date(c.createdAt).toLocaleDateString()}
                        </p>
                        {c.officialRemarks && (
                          <p className="text-xs text-teal-800 bg-teal-50 inline-block rounded px-2 py-1">
                            Official Remark: {c.officialRemarks}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700">
                          <ThumbsUp className="h-3.5 w-3.5 text-teal-600" /> {c.upvoteCount}
                        </span>
                        <Link
                          to={`/track/${c.complaintId}`}
                          className="civic-btn-outline py-1.5 px-3 text-xs"
                        >
                          Track & Comment <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'overview' && notifications.length > 0 && (
            <div className="mt-6 civic-card p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-bold text-navy-900">Latest Updates</h2>
                <button
                  onClick={() => setActiveTab('notifications')}
                  className="text-xs font-semibold text-teal-700 hover:underline"
                >
                  View All ({notifications.length})
                </button>
              </div>
              <div className="space-y-2">
                {notifications.slice(0, 3).map((n) => (
                  <div
                    key={n._id}
                    className={`rounded-lg border p-3 text-sm ${
                      n.isRead ? 'border-slate-200 bg-white' : 'border-teal-200 bg-teal-50/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-navy-900">{n.title}</span>
                      <span className="text-xs text-slate-400">
                        {new Date(n.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="civic-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-200 p-5">
                <h2 className="text-base font-bold text-navy-900">All Notifications</h2>
                {unreadCount > 0 && (
                  <button onClick={markAllRead} className="civic-btn-outline py-1.5 px-3 text-xs">
                    <CheckCheck className="h-4 w-4" /> Mark All Read
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  No notifications yet. You will be alerted whenever complaint status changes.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {notifications.map((n) => (
                    <div
                      key={n._id}
                      className={`flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between ${
                        n.isRead ? 'bg-white' : 'bg-teal-50/40'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          {!n.isRead && <span className="h-2 w-2 rounded-full bg-teal-600" />}
                          <h3 className="text-sm font-bold text-navy-900">{n.title}</h3>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {new Date(n.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Link
                          to={`/track/${n.complaintCode}`}
                          className="civic-btn-outline py-1.5 px-3 text-xs"
                        >
                          View Issue
                        </Link>
                        {!n.isRead && (
                          <button
                            onClick={() => markAsRead(n._id)}
                            className="rounded-lg bg-teal-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                          >
                            Mark Read
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'profile' && <ProfileSettingsPanel showActivity />}
        </>
      )}
    </DashboardLayout>
  );
}
