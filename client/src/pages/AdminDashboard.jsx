import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  FileSpreadsheet,
  MapPin,
  Building2,
  Users,
  Search,
  Trash2,
  Edit3,
  Plus,
  ExternalLink,
  Mail,
  Activity,
  UserCog,
  Download,
  FileText,
  Eye,
  Ban,
  CheckCircle2,
  Star,
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Title,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import AdminLayout from '../components/AdminLayout';
import ComplaintMap from '../components/ComplaintMap';
import ProfileSettingsPanel from '../components/ProfileSettingsPanel';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';
import { StatCardsSkeleton, TableSkeleton, ChartSkeleton } from '../components/SkeletonLoader';
import { CATEGORIES, COMPLAINT_STATUSES, PRIORITIES } from '../constants/civicData';
import { useToast } from '../context/ToastContext';
import { downloadServerCsv, exportComplaintsPdf, exportUsersPdf } from '../utils/exportHelpers';
import api from '../services/api';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Title
);

export default function AdminDashboard() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('analytics');
  const [loading, setLoading] = useState(true);

  const [analytics, setAnalytics] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [users, setUsers] = useState([]);
  const [contactMessages, setContactMessages] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);

  // Complaint filters & sort
  const [filters, setFilters] = useState({
    category: 'All',
    status: 'All',
    priority: 'All',
    search: '',
    dateFrom: '',
    dateTo: '',
    sort: 'newest',
  });

  // User filters & sort
  const [userFilters, setUserFilters] = useState({
    search: '',
    role: 'All',
    status: 'All',
    sort: 'newest',
  });

  // Feedback filters
  const [feedbackFilters, setFeedbackFilters] = useState({
    status: 'All',
    type: 'All',
    search: '',
  });

  // Activity Log filters
  const [activityFilters, setActivityFilters] = useState({
    actionType: 'All',
    actorRole: 'All',
    search: '',
  });

  // Complaint Modals
  const [manageModal, setManageModal] = useState(null);
  const [manageForm, setManageForm] = useState({
    status: '',
    priority: '',
    departmentId: '',
    staffId: '',
    officialRemarks: '',
  });
  const [removeModal, setRemoveModal] = useState(null);
  const [removeReason, setRemoveReason] = useState('');

  // User Modals
  const [viewUserModal, setViewUserModal] = useState(null);
  const [editUserModal, setEditUserModal] = useState(null);
  const [editUserForm, setEditUserForm] = useState({
    name: '',
    phone: '',
    address: '',
    role: 'citizen',
    isActive: true,
    blockReason: '',
  });
  const [deleteUserModal, setDeleteUserModal] = useState(null);

  // Feedback Modal
  const [feedbackModal, setFeedbackModal] = useState(null);
  const [feedbackForm, setFeedbackForm] = useState({ status: 'New', adminNotes: '' });

  // Create Department & Staff Forms
  const [deptForm, setDeptForm] = useState({
    name: '',
    code: '',
    description: '',
    contactEmail: '',
    contactPhone: '',
  });
  const [staffForm, setStaffForm] = useState({
    name: '',
    email: '',
    password: '',
    departmentId: '',
    employeeId: '',
    designation: 'Field Officer',
    phone: '',
  });
  const [saving, setSaving] = useState(false);

  const loadComplaints = useCallback(async () => {
    try {
      const params = { sort: filters.sort };
      if (filters.category !== 'All') params.category = filters.category;
      if (filters.status !== 'All') params.status = filters.status;
      if (filters.priority !== 'All') params.priority = filters.priority;
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.dateFrom) params.dateFrom = filters.dateFrom;
      if (filters.dateTo) params.dateTo = filters.dateTo;
      const { data } = await api.get('/complaints', { params });
      setComplaints(data.complaints || []);
    } catch {
      toast.error('Failed to load complaints.');
    }
  }, [filters, toast]);

  const loadUsers = useCallback(async () => {
    try {
      const params = { sort: userFilters.sort };
      if (userFilters.role !== 'All') params.role = userFilters.role;
      if (userFilters.status !== 'All') params.status = userFilters.status;
      if (userFilters.search.trim()) params.search = userFilters.search.trim();
      const { data } = await api.get('/admin/users', { params });
      setUsers(data.users || []);
    } catch {
      toast.error('Failed to load users.');
    }
  }, [userFilters, toast]);

  const loadFeedback = useCallback(async () => {
    try {
      const params = {};
      if (feedbackFilters.status !== 'All') params.status = feedbackFilters.status;
      if (feedbackFilters.type !== 'All') params.type = feedbackFilters.type;
      if (feedbackFilters.search.trim()) params.search = feedbackFilters.search.trim();
      const { data } = await api.get('/admin/contact-messages', { params });
      setContactMessages(data.messages || []);
    } catch {
      toast.error('Failed to load feedback & inquiries.');
    }
  }, [feedbackFilters, toast]);

  const loadActivities = useCallback(async () => {
    try {
      const params = { limit: 60 };
      if (activityFilters.actionType !== 'All') params.actionType = activityFilters.actionType;
      if (activityFilters.actorRole !== 'All') params.actorRole = activityFilters.actorRole;
      if (activityFilters.search.trim()) params.search = activityFilters.search.trim();
      const { data } = await api.get('/admin/activities', { params });
      setActivityLogs(data.activities || []);
    } catch {
      toast.error('Failed to load activity audit log.');
    }
  }, [activityFilters, toast]);

  const loadCoreAdminData = useCallback(async () => {
    try {
      const [anRes, deptRes, staffRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/departments'),
        api.get('/admin/staff'),
      ]);
      setAnalytics(anRes.data);
      setDepartments(deptRes.data.departments || []);
      setStaffList(staffRes.data.staff || []);
    } catch {
      toast.error('Failed to load admin analytics.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadCoreAdminData();
  }, [loadCoreAdminData]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    loadFeedback();
  }, [loadFeedback]);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  const handleExportCsv = async (resource) => {
    try {
      await downloadServerCsv(resource);
      toast.success(`Exported ${resource} CSV successfully.`);
      loadActivities();
    } catch {
      toast.error('CSV export failed.');
    }
  };

  // Complaint Management Handlers
  const openManageModal = (c) => {
    setManageModal(c);
    setManageForm({
      status: c.status,
      priority: c.priority,
      departmentId: c.assignedDepartment?._id || c.suggestedDepartment?._id || '',
      staffId: c.assignedStaff?._id || '',
      officialRemarks: c.officialRemarks || '',
    });
  };

  const handleSaveManagement = async (e) => {
    e.preventDefault();
    if (!manageModal) return;
    setSaving(true);
    try {
      if (manageForm.departmentId || manageForm.staffId) {
        await api.patch(`/admin/complaints/${manageModal._id}/assign`, {
          departmentId: manageForm.departmentId || undefined,
          staffId: manageForm.staffId || undefined,
          officialRemarks: manageForm.officialRemarks,
        });
      }
      await api.patch(`/admin/complaints/${manageModal._id}/status`, {
        status: manageForm.status,
        priority: manageForm.priority,
        officialRemarks: manageForm.officialRemarks,
      });
      setManageModal(null);
      toast.success(`Updated complaint ${manageModal.complaintId}.`);
      await Promise.all([loadComplaints(), loadCoreAdminData(), loadActivities()]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update complaint.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveComplaint = async (e) => {
    e.preventDefault();
    if (!removeModal) return;
    setSaving(true);
    try {
      await api.delete(`/admin/complaints/${removeModal._id}`, {
        data: { reason: removeReason },
      });
      toast.success(`Removed complaint ${removeModal.complaintId}.`);
      setRemoveModal(null);
      setRemoveReason('');
      await Promise.all([loadComplaints(), loadCoreAdminData(), loadActivities()]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove complaint.');
    } finally {
      setSaving(false);
    }
  };

  // User CRUD Handlers
  const openViewUser = async (userId) => {
    try {
      const { data } = await api.get(`/admin/users/${userId}`);
      setViewUserModal(data);
    } catch {
      toast.error('Could not fetch user details.');
    }
  };

  const openEditUser = (u) => {
    setEditUserModal(u);
    setEditUserForm({
      name: u.name,
      phone: u.phone || '',
      address: u.address || '',
      role: u.role,
      isActive: u.isActive,
      blockReason: u.blockReason || '',
    });
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    if (!editUserModal) return;
    setSaving(true);
    try {
      await api.patch(`/admin/users/${editUserModal._id}`, editUserForm);
      setEditUserModal(null);
      toast.success('User account updated.');
      await Promise.all([loadUsers(), loadCoreAdminData(), loadActivities()]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update user.');
    } finally {
      setSaving(false);
    }
  };

  const toggleUserActive = async (u) => {
    try {
      const { data } = await api.patch(`/admin/users/${u._id}/toggle-status`, {
        reason: u.isActive ? 'Blocked by administrator review' : '',
      });
      toast.success(data.message);
      await Promise.all([loadUsers(), loadCoreAdminData(), loadActivities()]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed.');
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteUserModal) return;
    setSaving(true);
    try {
      await api.delete(`/admin/users/${deleteUserModal._id}`);
      toast.success(`Deleted account ${deleteUserModal.email}.`);
      setDeleteUserModal(null);
      await Promise.all([loadUsers(), loadCoreAdminData(), loadActivities()]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete user.');
    } finally {
      setSaving(false);
    }
  };

  // Department & Staff
  const handleCreateDepartment = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/departments', deptForm);
      setDeptForm({ name: '', code: '', description: '', contactEmail: '', contactPhone: '' });
      toast.success('Department created.');
      await Promise.all([loadCoreAdminData(), loadActivities()]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create department.');
    }
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/staff', staffForm);
      setStaffForm({
        name: '',
        email: '',
        password: '',
        departmentId: '',
        employeeId: '',
        designation: 'Field Officer',
        phone: '',
      });
      toast.success('Staff account registered.');
      await Promise.all([loadCoreAdminData(), loadUsers(), loadActivities()]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create staff.');
    }
  };

  // Feedback
  const handleUpdateFeedback = async (e) => {
    e.preventDefault();
    if (!feedbackModal) return;
    setSaving(true);
    try {
      await api.patch(`/admin/contact-messages/${feedbackModal._id}`, feedbackForm);
      setFeedbackModal(null);
      toast.success('Feedback record updated.');
      await Promise.all([loadFeedback(), loadCoreAdminData(), loadActivities()]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update feedback.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFeedback = async (id) => {
    try {
      await api.delete(`/admin/contact-messages/${id}`);
      toast.success('Feedback entry deleted.');
      await Promise.all([loadFeedback(), loadCoreAdminData()]);
    } catch {
      toast.error('Failed to delete inquiry.');
    }
  };

  const summary = analytics?.summary || {};
  const navItems = [
    { id: 'analytics', label: 'Overview & Analytics', icon: BarChart3 },
    { id: 'users', label: 'User Management', icon: Users, badge: summary.totalUsers },
    { id: 'complaints', label: 'Complaints & Data', icon: FileSpreadsheet, badge: summary.total },
    { id: 'map', label: 'City Issue Map', icon: MapPin },
    { id: 'departments', label: 'Departments & Staff', icon: Building2 },
    { id: 'messages', label: 'Feedback & Support', icon: Mail, badge: summary.newFeedback },
    { id: 'activities', label: 'Activity Audit Log', icon: Activity },
    { id: 'profile', label: 'Profile & Security', icon: UserCog },
  ];

  // Shared dark-friendly card classes
  const cardCls =
    'rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm transition-colors';
  const inputCls =
    'w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20';

  // Chart datasets
  const categoryChartData = {
    labels: (analytics?.byCategory || []).map((c) => c._id.split(' ')[0]),
    datasets: [
      {
        label: 'Complaints',
        data: (analytics?.byCategory || []).map((c) => c.count),
        backgroundColor: '#0d9488',
        borderRadius: 6,
      },
    ],
  };

  const statusChartData = {
    labels: (analytics?.statusDistribution || []).map((s) => s.status),
    datasets: [
      {
        data: (analytics?.statusDistribution || []).map((s) => s.count),
        backgroundColor: ['#f59e0b', '#f97316', '#6366f1', '#0d9488', '#10b981', '#64748b'],
      },
    ],
  };

  const trendChartData = {
    labels: (analytics?.monthlyTrend || []).map((m) => m.label),
    datasets: [
      {
        label: 'Submitted',
        data: (analytics?.monthlyTrend || []).map((m) => m.submitted),
        borderColor: '#38bdf8',
        backgroundColor: 'rgba(56,189,248,0.15)',
        tension: 0.3,
      },
      {
        label: 'Resolved',
        data: (analytics?.monthlyTrend || []).map((m) => m.resolved),
        borderColor: '#10b981',
        backgroundColor: 'rgba(16,185,129,0.15)',
        tension: 0.3,
      },
    ],
  };

  return (
    <AdminLayout
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      quickSearch={activeTab === 'users' ? userFilters.search : filters.search}
      onQuickSearchChange={(val) => {
        if (activeTab === 'users') setUserFilters((p) => ({ ...p, search: val }));
        else setFilters((p) => ({ ...p, search: val }));
      }}
    >
      {/* Top KPI Cards */}
      {loading ? (
        <div className="mb-8">
          <StatCardsSkeleton count={4} />
        </div>
      ) : (
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className={`${cardCls} p-5 border-l-4 border-l-navy-700 dark:border-l-sky-400`}>
            <span className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
              Registered Users
            </span>
            <p className="mt-2 text-3xl font-extrabold text-navy-900 dark:text-white">
              {summary.totalUsers || 0}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                {summary.activeUsers || 0} active
              </span>{' '}
              •{' '}
              <span className="text-red-600 dark:text-red-400 font-semibold">
                {summary.inactiveUsers || 0} blocked
              </span>
            </p>
          </div>

          <div className={`${cardCls} p-5 border-l-4 border-l-amber-500`}>
            <span className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
              Total Complaints
            </span>
            <p className="mt-2 text-3xl font-extrabold text-navy-900 dark:text-white">
              {summary.total || 0}
            </p>
            <p className="mt-1 text-xs text-amber-600 dark:text-amber-400 font-semibold">
              {summary.pending || 0} pending / assigned
            </p>
          </div>

          <div className={`${cardCls} p-5 border-l-4 border-l-teal-600`}>
            <span className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
              Resolution Progress
            </span>
            <p className="mt-2 text-3xl font-extrabold text-teal-600 dark:text-teal-400">
              {summary.resolved || 0}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {summary.inProgress || 0} currently in progress
            </p>
          </div>

          <div className={`${cardCls} p-5 border-l-4 border-l-indigo-500`}>
            <span className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
              Feedback & Support
            </span>
            <p className="mt-2 text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
              {summary.totalFeedback || 0}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {summary.newFeedback || 0} awaiting review
            </p>
          </div>
        </div>
      )}

      {/* TAB: ANALYTICS */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-extrabold text-navy-900 dark:text-white">
                Platform Analytics & Reports
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real-time metrics across complaints, users, and municipal departments
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => handleExportCsv('complaints')}
                className="civic-btn-outline dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 py-2 px-3 text-xs"
              >
                <Download className="h-3.5 w-3.5" /> Complaints CSV
              </button>
              <button
                onClick={() => {
                  exportComplaintsPdf(complaints, summary);
                  toast.success('Complaints PDF downloaded.');
                }}
                className="civic-btn-teal py-2 px-3 text-xs"
              >
                <FileText className="h-3.5 w-3.5" /> Complaints PDF
              </button>
            </div>
          </div>

          {loading || !analytics ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <ChartSkeleton />
              <ChartSkeleton />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className={`lg:col-span-7 ${cardCls} p-5`}>
                  <h2 className="text-sm font-bold text-navy-900 dark:text-white mb-4">
                    Complaints by Category
                  </h2>
                  <div className="h-64">
                    <Bar
                      data={categoryChartData}
                      options={{ responsive: true, maintainAspectRatio: false }}
                    />
                  </div>
                </div>
                <div className={`lg:col-span-5 ${cardCls} p-5`}>
                  <h2 className="text-sm font-bold text-navy-900 dark:text-white mb-4">
                    Status Distribution
                  </h2>
                  <div className="h-64 flex justify-center">
                    <Doughnut
                      data={statusChartData}
                      options={{ responsive: true, maintainAspectRatio: false }}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className={`lg:col-span-7 ${cardCls} p-5`}>
                  <h2 className="text-sm font-bold text-navy-900 dark:text-white mb-4">
                    Monthly Submission vs Resolution Trend
                  </h2>
                  <div className="h-60">
                    <Line
                      data={trendChartData}
                      options={{ responsive: true, maintainAspectRatio: false }}
                    />
                  </div>
                </div>
                <div className={`lg:col-span-5 ${cardCls} p-5`}>
                  <h2 className="text-sm font-bold text-navy-900 dark:text-white mb-4">
                    Department Workload
                  </h2>
                  <div className="space-y-3">
                    {(analytics.byDepartment || []).length === 0 ? (
                      <p className="text-xs text-slate-500">No assigned department metrics yet.</p>
                    ) : (
                      analytics.byDepartment.map((d) => (
                        <div
                          key={d._id}
                          className="rounded-lg bg-slate-50 dark:bg-slate-800 p-3 border border-slate-200 dark:border-slate-700"
                        >
                          <div className="flex justify-between text-xs font-bold text-navy-900 dark:text-white">
                            <span>{d.name}</span>
                            <span>
                              {d.resolved}/{d.total} resolved
                            </span>
                          </div>
                          <div className="mt-2 h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                            <div
                              className="h-full bg-teal-600"
                              style={{ width: `${d.total ? (d.resolved / d.total) * 100 : 0}%` }}
                            />
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Recent Activities Table */}
              <div className={`${cardCls} overflow-hidden`}>
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 p-5">
                  <h2 className="text-sm font-bold text-navy-900 dark:text-white">
                    Recent Platform Activities
                  </h2>
                  <button
                    onClick={() => setActiveTab('activities')}
                    className="text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline"
                  >
                    Full Audit Log →
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 uppercase text-slate-500 dark:text-slate-400">
                      <tr>
                        <th className="p-3.5">Actor</th>
                        <th className="p-3.5">Action</th>
                        <th className="p-3.5">Summary</th>
                        <th className="p-3.5 text-right">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {(analytics.recentActivities || []).map((act) => (
                        <tr key={act._id}>
                          <td className="p-3.5 font-semibold text-navy-900 dark:text-white">
                            {act.actorName}{' '}
                            <span className="ml-1 rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase text-teal-700 dark:text-teal-300">
                              {act.actorRole}
                            </span>
                          </td>
                          <td className="p-3.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                            {act.actionType}
                          </td>
                          <td className="p-3.5 text-slate-700 dark:text-slate-300">{act.summary}</td>
                          <td className="p-3.5 text-right text-slate-400">
                            {new Date(act.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB: USER MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-extrabold text-navy-900 dark:text-white">
                User Account Management
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Search, filter, inspect activity, edit roles, block/unblock, or delete accounts
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => handleExportCsv('users')}
                className="civic-btn-outline dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 py-2 px-3 text-xs"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </button>
              <button
                onClick={() => {
                  exportUsersPdf(users);
                  toast.success('Users PDF downloaded.');
                }}
                className="civic-btn-teal py-2 px-3 text-xs"
              >
                <FileText className="h-3.5 w-3.5" /> Export PDF
              </button>
            </div>
          </div>

          <div className={`${cardCls} p-4 grid grid-cols-1 gap-3 md:grid-cols-4`}>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={userFilters.search}
                onChange={(e) => setUserFilters({ ...userFilters, search: e.target.value })}
                placeholder="Search name, email, phone..."
                className={`${inputCls} pl-9`}
              />
            </div>
            <select
              value={userFilters.role}
              onChange={(e) => setUserFilters({ ...userFilters, role: e.target.value })}
              className={inputCls}
            >
              <option value="All">All Roles</option>
              <option value="citizen">Citizen</option>
              <option value="staff">Staff</option>
              <option value="admin">Admin</option>
            </select>
            <select
              value={userFilters.status}
              onChange={(e) => setUserFilters({ ...userFilters, status: e.target.value })}
              className={inputCls}
            >
              <option value="All">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Blocked / Inactive</option>
            </select>
            <select
              value={userFilters.sort}
              onChange={(e) => setUserFilters({ ...userFilters, sort: e.target.value })}
              className={inputCls}
            >
              <option value="newest">Sort: Newest Joined</option>
              <option value="oldest">Sort: Oldest Joined</option>
              <option value="name_asc">Sort: Name (A–Z)</option>
              <option value="name_desc">Sort: Name (Z–A)</option>
              <option value="role">Sort: Role</option>
            </select>
          </div>

          <div className={`${cardCls} overflow-x-auto`}>
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="p-4">User</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Complaints</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Last Login</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="p-4">
                      <p className="font-bold text-navy-900 dark:text-white">{u.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{u.email}</p>
                    </td>
                    <td className="p-4">
                      <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-bold uppercase text-teal-700 dark:text-teal-300">
                        {u.role}
                      </span>
                    </td>
                    <td className="p-4 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {u.complaintsCount ?? 0}
                    </td>
                    <td className="p-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.isActive
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Blocked'}
                      </span>
                    </td>
                    <td className="p-4 text-xs text-slate-500 dark:text-slate-400">
                      {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString() : 'Never'}
                    </td>
                    <td className="p-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => openViewUser(u._id)}
                          title="View Details & Activity"
                          className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openEditUser(u)}
                          title="Edit User"
                          className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 text-navy-700 dark:text-sky-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => toggleUserActive(u)}
                          title={u.isActive ? 'Block User' : 'Unblock User'}
                          className={`rounded-lg p-1.5 ${
                            u.isActive
                              ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-300'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300'
                          }`}
                        >
                          {u.isActive ? (
                            <Ban className="h-4 w-4" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          onClick={() => setDeleteUserModal(u)}
                          title="Delete Account"
                          className="rounded-lg bg-red-50 dark:bg-red-950/50 p-1.5 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/60"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: MANAGE COMPLAINTS */}
      {activeTab === 'complaints' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-extrabold text-navy-900 dark:text-white">
                Complaints & Submissions Management
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Filter, sort, assign departments & staff, override priority, or export reports
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => handleExportCsv('complaints')}
                className="civic-btn-outline dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 py-2 px-3 text-xs"
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </button>
              <button
                onClick={() => {
                  exportComplaintsPdf(complaints, summary);
                  toast.success('Filtered complaints PDF downloaded.');
                }}
                className="civic-btn-teal py-2 px-3 text-xs"
              >
                <FileText className="h-3.5 w-3.5" /> PDF
              </button>
            </div>
          </div>

          <div className={`${cardCls} p-4 grid grid-cols-1 gap-3 md:grid-cols-6`}>
            <div className="relative md:col-span-2">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                placeholder="Search ID, title, location..."
                className={`${inputCls} pl-9`}
              />
            </div>
            <select
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              className={inputCls}
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className={inputCls}
            >
              <option value="All">All Statuses</option>
              {COMPLAINT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={filters.priority}
              onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
              className={inputCls}
            >
              <option value="All">All Priorities</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <select
              value={filters.sort}
              onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
              className={inputCls}
            >
              <option value="newest">Sort: Newest</option>
              <option value="oldest">Sort: Oldest</option>
              <option value="upvotes">Sort: Most Upvoted</option>
              <option value="priority">Sort: Highest Priority</option>
            </select>
          </div>

          <div className={`${cardCls} overflow-x-auto`}>
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="p-4">ID & Title</th>
                  <th className="p-4">Category & Location</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Priority</th>
                  <th className="p-4">Assigned To</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {complaints.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="p-4 max-w-xs">
                      <span className="font-mono text-xs font-bold text-navy-800 dark:text-teal-300">
                        {c.complaintId}
                      </span>
                      <p className="font-semibold text-slate-900 dark:text-white line-clamp-1">
                        {c.title}
                      </p>
                      <span className="text-xs text-slate-400">👍 {c.upvoteCount} upvotes</span>
                    </td>
                    <td className="p-4 text-xs text-slate-600 dark:text-slate-300">
                      <p className="font-medium text-slate-800 dark:text-slate-200">{c.category}</p>
                      <p>{c.location?.address}</p>
                    </td>
                    <td className="p-4">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="p-4">
                      <PriorityBadge priority={c.priority} />
                    </td>
                    <td className="p-4 text-xs">
                      <p className="font-semibold text-navy-900 dark:text-white">
                        {c.assignedDepartment?.name || 'Unassigned'}
                      </p>
                      <p className="text-slate-500 dark:text-slate-400">
                        {c.assignedStaff?.user?.name ||
                          (c.suggestedDepartment ? `Suggested: ${c.suggestedDepartment.code}` : '—')}
                      </p>
                    </td>
                    <td className="p-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={`/track/${c.complaintId}`}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          title="Inspect Timeline"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Link>
                        <button
                          onClick={() => openManageModal(c)}
                          className="rounded-lg bg-navy-800 dark:bg-teal-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-navy-700 inline-flex items-center gap-1"
                        >
                          <Edit3 className="h-3.5 w-3.5" /> Manage
                        </button>
                        <button
                          onClick={() => setRemoveModal(c)}
                          className="rounded-lg bg-red-50 dark:bg-red-950/50 p-1.5 text-red-600 dark:text-red-400 hover:bg-red-100"
                          title="Remove Duplicate / Inappropriate"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: MAP */}
      {activeTab === 'map' && (
        <div className={`${cardCls} p-5 space-y-4`}>
          <h2 className="text-base font-bold text-navy-900 dark:text-white">
            City-Wide Complaint Map
          </h2>
          <ComplaintMap complaints={complaints} height="540px" />
        </div>
      )}

      {/* TAB: DEPARTMENTS & STAFF */}
      {activeTab === 'departments' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <form onSubmit={handleCreateDepartment} className={`${cardCls} p-5 space-y-3`}>
              <h2 className="text-base font-bold text-navy-900 dark:text-white flex items-center gap-2">
                <Plus className="h-4 w-4 text-teal-600" /> Add Municipal Department
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Department Name"
                  value={deptForm.name}
                  onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                  className={inputCls}
                />
                <input
                  type="text"
                  required
                  placeholder="Code (e.g. ENV-CTRL)"
                  value={deptForm.code}
                  onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="email"
                  placeholder="Contact Email"
                  value={deptForm.contactEmail}
                  onChange={(e) => setDeptForm({ ...deptForm, contactEmail: e.target.value })}
                  className={inputCls}
                />
                <input
                  type="text"
                  placeholder="Contact Phone"
                  value={deptForm.contactPhone}
                  onChange={(e) => setDeptForm({ ...deptForm, contactPhone: e.target.value })}
                  className={inputCls}
                />
              </div>
              <input
                type="text"
                placeholder="Description"
                value={deptForm.description}
                onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
                className={inputCls}
              />
              <button type="submit" className="civic-btn-primary">
                Create Department
              </button>
            </form>

            <form onSubmit={handleCreateStaff} className={`${cardCls} p-5 space-y-3`}>
              <h2 className="text-base font-bold text-navy-900 dark:text-white flex items-center gap-2">
                <Plus className="h-4 w-4 text-teal-600" /> Register Department Staff Member
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={staffForm.name}
                  onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                  className={inputCls}
                />
                <input
                  type="email"
                  required
                  placeholder="Staff Email"
                  value={staffForm.email}
                  onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="password"
                  required
                  placeholder="Password (8+ chars)"
                  value={staffForm.password}
                  onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                  className={inputCls}
                />
                <input
                  type="text"
                  required
                  placeholder="Employee ID (e.g. EMP-501)"
                  value={staffForm.employeeId}
                  onChange={(e) => setStaffForm({ ...staffForm, employeeId: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  required
                  value={staffForm.departmentId}
                  onChange={(e) => setStaffForm({ ...staffForm, departmentId: e.target.value })}
                  className={inputCls}
                >
                  <option value="">Select Department</option>
                  {departments.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Designation"
                  value={staffForm.designation}
                  onChange={(e) => setStaffForm({ ...staffForm, designation: e.target.value })}
                  className={inputCls}
                />
              </div>
              <button type="submit" className="civic-btn-teal">
                Create Staff Account
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className={`${cardCls} p-5`}>
              <h3 className="text-sm font-bold text-navy-900 dark:text-white mb-3">
                Departments ({departments.length})
              </h3>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {departments.map((d) => (
                  <div
                    key={d._id}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 text-xs"
                  >
                    <div className="flex justify-between font-bold text-navy-900 dark:text-white">
                      <span>{d.name}</span>
                      <span className="font-mono text-teal-600 dark:text-teal-400">{d.code}</span>
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">{d.description}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className={`${cardCls} p-5`}>
              <h3 className="text-sm font-bold text-navy-900 dark:text-white mb-3">
                Registered Staff ({staffList.length})
              </h3>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {staffList.map((s) => (
                  <div
                    key={s._id}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 text-xs"
                  >
                    <div className="flex justify-between font-bold text-navy-900 dark:text-white">
                      <span>{s.user?.name}</span>
                      <span className="font-mono text-teal-600 dark:text-teal-400">
                        {s.employeeId}
                      </span>
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                      {s.designation} • {s.department?.name} ({s.user?.email})
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: FEEDBACK & INQUIRIES */}
      {activeTab === 'messages' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-xl font-extrabold text-navy-900 dark:text-white">
              Citizen Feedback & Support Inquiries
            </h1>
            <button
              onClick={() => handleExportCsv('feedback')}
              className="civic-btn-outline dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 py-2 px-3 text-xs"
            >
              <Download className="h-3.5 w-3.5" /> Export Feedback CSV
            </button>
          </div>

          <div className={`${cardCls} p-4 grid grid-cols-1 gap-3 md:grid-cols-3`}>
            <input
              type="text"
              value={feedbackFilters.search}
              onChange={(e) => setFeedbackFilters({ ...feedbackFilters, search: e.target.value })}
              placeholder="Search sender, subject, message..."
              className={inputCls}
            />
            <select
              value={feedbackFilters.type}
              onChange={(e) => setFeedbackFilters({ ...feedbackFilters, type: e.target.value })}
              className={inputCls}
            >
              <option value="All">All Types</option>
              <option value="Support">Support</option>
              <option value="Feedback">Feedback</option>
              <option value="Complaint">Complaint</option>
              <option value="Partnership">Partnership</option>
            </select>
            <select
              value={feedbackFilters.status}
              onChange={(e) => setFeedbackFilters({ ...feedbackFilters, status: e.target.value })}
              className={inputCls}
            >
              <option value="All">All Statuses</option>
              <option value="New">New</option>
              <option value="In Review">In Review</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>

          <div className={`${cardCls} divide-y divide-slate-200 dark:divide-slate-800`}>
            {contactMessages.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No feedback or support messages match your filter.
              </div>
            ) : (
              contactMessages.map((m) => (
                <div
                  key={m._id}
                  className="p-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-navy-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-navy-800 dark:text-teal-300">
                        {m.type || 'Support'}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          m.status === 'Resolved'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : m.status === 'In Review'
                            ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                            : 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                        }`}
                      >
                        {m.status}
                      </span>
                      {m.rating && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-500">
                          <Star className="h-3.5 w-3.5 fill-amber-400" /> {m.rating}/5
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-navy-900 dark:text-white">{m.subject}</h3>
                    <p className="text-xs text-teal-700 dark:text-teal-400">
                      {m.name} ({m.email}) • {new Date(m.createdAt).toLocaleString()}
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{m.message}</p>
                    {m.adminNotes && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 rounded p-2">
                        <strong>Admin Notes:</strong> {m.adminNotes}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => {
                        setFeedbackModal(m);
                        setFeedbackForm({ status: m.status, adminNotes: m.adminNotes || '' });
                      }}
                      className="civic-btn-teal py-1.5 px-3 text-xs"
                    >
                      Respond
                    </button>
                    <button
                      onClick={() => handleDeleteFeedback(m._id)}
                      className="rounded-lg bg-red-50 dark:bg-red-950/50 p-2 text-red-600 dark:text-red-400 hover:bg-red-100"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB: ACTIVITY AUDIT LOG */}
      {activeTab === 'activities' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-xl font-extrabold text-navy-900 dark:text-white">
              System Activity Audit Log
            </h1>
            <button
              onClick={() => handleExportCsv('activities')}
              className="civic-btn-outline dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 py-2 px-3 text-xs"
            >
              <Download className="h-3.5 w-3.5" /> Export Audit CSV
            </button>
          </div>

          <div className={`${cardCls} p-4 grid grid-cols-1 gap-3 md:grid-cols-3`}>
            <input
              type="text"
              value={activityFilters.search}
              onChange={(e) => setActivityFilters({ ...activityFilters, search: e.target.value })}
              placeholder="Search actor, target ID, summary..."
              className={inputCls}
            />
            <select
              value={activityFilters.actorRole}
              onChange={(e) =>
                setActivityFilters({ ...activityFilters, actorRole: e.target.value })
              }
              className={inputCls}
            >
              <option value="All">All Actor Roles</option>
              <option value="admin">Admin</option>
              <option value="staff">Staff</option>
              <option value="citizen">Citizen</option>
            </select>
            <select
              value={activityFilters.actionType}
              onChange={(e) =>
                setActivityFilters({ ...activityFilters, actionType: e.target.value })
              }
              className={inputCls}
            >
              <option value="All">All Action Types</option>
              <option value="ADMIN_LOGIN">Admin Login</option>
              <option value="LOGIN">User Login</option>
              <option value="REGISTER">Registration</option>
              <option value="COMPLAINT_SUBMIT">Complaint Submit</option>
              <option value="COMPLAINT_STATUS_UPDATE">Status Update</option>
              <option value="COMPLAINT_ASSIGN">Complaint Assign</option>
              <option value="USER_UPDATE">User Update</option>
              <option value="USER_BLOCK">User Block</option>
              <option value="USER_DELETE">User Delete</option>
              <option value="DATA_EXPORT">Data Export</option>
            </select>
          </div>

          <div className={`${cardCls} overflow-x-auto`}>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="p-3.5">Timestamp</th>
                  <th className="p-3.5">Actor</th>
                  <th className="p-3.5">Action</th>
                  <th className="p-3.5">Target</th>
                  <th className="p-3.5">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {activityLogs.map((log) => (
                  <tr key={log._id}>
                    <td className="p-3.5 text-slate-400 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="p-3.5 font-semibold text-navy-900 dark:text-white">
                      {log.actorName} ({log.actorRole})
                    </td>
                    <td className="p-3.5 font-mono text-[11px] text-teal-700 dark:text-teal-300">
                      {log.actionType}
                    </td>
                    <td className="p-3.5 font-mono text-[11px] text-slate-500">
                      {log.targetType} {log.targetId ? `#${log.targetId}` : ''}
                    </td>
                    <td className="p-3.5 text-slate-700 dark:text-slate-300">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: ADMIN PROFILE & SECURITY */}
      {activeTab === 'profile' && <ProfileSettingsPanel showActivity />}

      {/* MODAL: Manage / Assign Complaint */}
      {manageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-2xl space-y-4">
            <div>
              <span className="font-mono text-xs font-bold text-teal-600 dark:text-teal-400">
                {manageModal.complaintId}
              </span>
              <h3 className="text-lg font-extrabold text-navy-900 dark:text-white">
                {manageModal.title}
              </h3>
              {manageModal.suggestedDepartment && (
                <p className="text-xs text-teal-700 dark:text-teal-400 mt-1">
                  Rule-Based Suggested Department:{' '}
                  <strong>{manageModal.suggestedDepartment.name}</strong>
                </p>
              )}
            </div>

            <form onSubmit={handleSaveManagement} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
                    Workflow Status
                  </label>
                  <select
                    value={manageForm.status}
                    onChange={(e) => setManageForm({ ...manageForm, status: e.target.value })}
                    className={inputCls}
                  >
                    {COMPLAINT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
                    Priority
                  </label>
                  <select
                    value={manageForm.priority}
                    onChange={(e) => setManageForm({ ...manageForm, priority: e.target.value })}
                    className={inputCls}
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
                  Assign Department
                </label>
                <select
                  value={manageForm.departmentId}
                  onChange={(e) => setManageForm({ ...manageForm, departmentId: e.target.value })}
                  className={inputCls}
                >
                  <option value="">-- Select Department --</option>
                  {departments.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
                  Assign Staff Officer
                </label>
                <select
                  value={manageForm.staffId}
                  onChange={(e) => setManageForm({ ...manageForm, staffId: e.target.value })}
                  className={inputCls}
                >
                  <option value="">-- Optional: Select Staff --</option>
                  {staffList.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.user?.name} ({s.employeeId} - {s.department?.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
                  Official Remarks
                </label>
                <textarea
                  rows={3}
                  value={manageForm.officialRemarks}
                  onChange={(e) =>
                    setManageForm({ ...manageForm, officialRemarks: e.target.value })
                  }
                  className={inputCls}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setManageModal(null)}
                  className="civic-btn-outline dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="civic-btn-teal">
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Remove Complaint */}
      {removeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-extrabold text-red-600">
              Remove Complaint {removeModal.complaintId}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Removing hides the complaint and records an official audit reason.
            </p>
            <form onSubmit={handleRemoveComplaint} className="space-y-4">
              <textarea
                rows={3}
                required
                minLength={5}
                value={removeReason}
                onChange={(e) => setRemoveReason(e.target.value)}
                placeholder="Reason (e.g., Duplicate of CL-2026-0001)"
                className={inputCls}
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRemoveModal(null)}
                  className="civic-btn-outline dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                >
                  {saving ? 'Removing...' : 'Confirm Removal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: View User Details & History */}
      {viewUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-navy-900 dark:text-white">
                  {viewUserModal.user.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {viewUserModal.user.email} • Role:{' '}
                  <strong className="uppercase">{viewUserModal.user.role}</strong>
                </p>
              </div>
              <button
                onClick={() => setViewUserModal(null)}
                className="civic-btn-outline dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 py-1 px-3 text-xs"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 p-4">
              <div>
                <span className="text-slate-400 block">Phone</span>
                <span className="font-semibold">{viewUserModal.user.phone || '—'}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Address</span>
                <span className="font-semibold">{viewUserModal.user.address || '—'}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Account Status</span>
                <span className="font-semibold">
                  {viewUserModal.user.isActive ? 'Active' : `Blocked (${viewUserModal.user.blockReason || 'Suspended'})`}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Joined</span>
                <span className="font-semibold">
                  {new Date(viewUserModal.user.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">
                Submitted Complaints ({viewUserModal.complaints?.length || 0})
              </h4>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {(viewUserModal.complaints || []).length === 0 ? (
                  <p className="text-xs text-slate-400">No submitted complaints.</p>
                ) : (
                  viewUserModal.complaints.map((c) => (
                    <div
                      key={c._id}
                      className="flex justify-between rounded-lg border border-slate-200 dark:border-slate-700 p-2.5 text-xs"
                    >
                      <span>
                        <strong className="font-mono text-teal-600">{c.complaintId}</strong> —{' '}
                        {c.title}
                      </span>
                      <StatusBadge status={c.status} />
                    </div>
                  ))
                )}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">
                User Activity History
              </h4>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {(viewUserModal.activities || []).length === 0 ? (
                  <p className="text-xs text-slate-400">No activity recorded.</p>
                ) : (
                  viewUserModal.activities.map((a) => (
                    <div
                      key={a._id}
                      className="flex justify-between text-xs border-b border-slate-100 dark:border-slate-800 py-1.5"
                    >
                      <span>{a.summary}</span>
                      <span className="text-slate-400 shrink-0 ml-2">
                        {new Date(a.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Edit User */}
      {editUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-extrabold text-navy-900 dark:text-white">
              Edit User: {editUserModal.email}
            </h3>
            <form onSubmit={handleSaveUser} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Name</label>
                <input
                  type="text"
                  required
                  value={editUserForm.name}
                  onChange={(e) => setEditUserForm({ ...editUserForm, name: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={editUserForm.phone}
                    onChange={(e) => setEditUserForm({ ...editUserForm, phone: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Role
                  </label>
                  <select
                    value={editUserForm.role}
                    onChange={(e) => setEditUserForm({ ...editUserForm, role: e.target.value })}
                    className={inputCls}
                  >
                    <option value="citizen">Citizen</option>
                    <option value="staff">Staff</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Address
                </label>
                <input
                  type="text"
                  value={editUserForm.address}
                  onChange={(e) => setEditUserForm({ ...editUserForm, address: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  id="userActiveToggle"
                  type="checkbox"
                  checked={editUserForm.isActive}
                  onChange={(e) => setEditUserForm({ ...editUserForm, isActive: e.target.checked })}
                />
                <label htmlFor="userActiveToggle" className="text-xs font-semibold">
                  Account Active (uncheck to block login)
                </label>
              </div>
              {!editUserForm.isActive && (
                <input
                  type="text"
                  placeholder="Block reason"
                  value={editUserForm.blockReason}
                  onChange={(e) =>
                    setEditUserForm({ ...editUserForm, blockReason: e.target.value })
                  }
                  className={inputCls}
                />
              )}
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditUserModal(null)}
                  className="civic-btn-outline dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="civic-btn-teal">
                  {saving ? 'Saving...' : 'Update User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Delete User */}
      {deleteUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-extrabold text-red-600">
              Delete User Account?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              This will permanently delete <strong>{deleteUserModal.name}</strong> (
              {deleteUserModal.email}) and their notifications/upvotes. This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteUserModal(null)}
                className="civic-btn-outline dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleDeleteUser}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                {saving ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Respond to Feedback */}
      {feedbackModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-extrabold text-navy-900 dark:text-white">
              Manage Inquiry: {feedbackModal.subject}
            </h3>
            <form onSubmit={handleUpdateFeedback} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Status
                </label>
                <select
                  value={feedbackForm.status}
                  onChange={(e) => setFeedbackForm({ ...feedbackForm, status: e.target.value })}
                  className={inputCls}
                >
                  <option value="New">New</option>
                  <option value="In Review">In Review</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Internal Admin Notes / Resolution
                </label>
                <textarea
                  rows={3}
                  value={feedbackForm.adminNotes}
                  onChange={(e) =>
                    setFeedbackForm({ ...feedbackForm, adminNotes: e.target.value })
                  }
                  className={inputCls}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFeedbackModal(null)}
                  className="civic-btn-outline dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="civic-btn-teal">
                  {saving ? 'Saving...' : 'Save Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
