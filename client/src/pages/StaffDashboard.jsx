import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  Upload,
  MapPin,
  ExternalLink,
  Wrench,
  UserCog,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import ProfileSettingsPanel from '../components/ProfileSettingsPanel';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';
import { TableSkeleton } from '../components/SkeletonLoader';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function StaffDashboard() {
  const { user } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('all');
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({ totalAssigned: 0, pending: 0, inProgress: 0, completed: 0 });
  const [staffProfile, setStaffProfile] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [updateForm, setUpdateForm] = useState({ status: 'In Progress', remarks: '' });
  const [completionFiles, setCompletionFiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  const loadTasks = useCallback(async () => {
    try {
      const statusParam =
        activeTab === 'pending' ? 'Pending' : activeTab === 'completed' ? 'Completed' : 'All';
      const { data } = await api.get('/staff/tasks', { params: { status: statusParam } });
      setTasks(data.complaints || []);
      setStats(data.stats || {});
      setStaffProfile(data.staffProfile || null);
    } catch {
      toast.error('Failed to load assigned tasks.');
    } finally {
      setLoading(false);
    }
  }, [activeTab, toast]);

  useEffect(() => {
    if (activeTab !== 'profile') {
      loadTasks();
    }
  }, [activeTab, loadTasks]);

  const openTaskModal = (task) => {
    setSelectedTask(task);
    setUpdateForm({
      status: ['Assigned', 'In Progress', 'Resolved'].includes(task.status)
        ? task.status
        : 'In Progress',
      remarks: '',
    });
    setCompletionFiles([]);
    setFeedback('');
  };

  const handleUpdateTask = async (e) => {
    e.preventDefault();
    if (!selectedTask) return;
    setSaving(true);
    setFeedback('');
    try {
      const formData = new FormData();
      formData.append('status', updateForm.status);
      formData.append('remarks', updateForm.remarks);
      completionFiles.forEach((f) => formData.append('images', f));

      await api.patch(`/staff/tasks/${selectedTask._id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(`Task ${selectedTask.complaintId} updated to ${updateForm.status}.`);
      setSelectedTask(null);
      await loadTasks();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Failed to update task.');
    } finally {
      setSaving(false);
    }
  };

  const navItems = [
    { id: 'all', label: 'All Assigned Tasks', icon: ClipboardList, badge: stats.totalAssigned },
    { id: 'pending', label: 'Pending / Active', icon: Clock, badge: stats.pending },
    { id: 'completed', label: 'Completed Tasks', icon: CheckCircle2, badge: stats.completed },
    { id: 'profile', label: 'Profile & Security', icon: UserCog },
  ];

  return (
    <DashboardLayout
      title="Department Staff Portal"
      subtitle={
        staffProfile
          ? `${staffProfile.department?.name} (${staffProfile.employeeId})`
          : user?.name
      }
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-navy-900">
          {activeTab === 'profile' ? 'Profile & Security Settings' : 'Field Operations Dashboard'}
        </h1>
        <p className="text-sm text-slate-600">
          Review assigned civic work orders, log repair progress, and upload completion proof photos.
        </p>
      </div>

      {/* Stat Cards */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="civic-card p-5 border-l-4 border-l-navy-800">
          <span className="text-xs font-bold uppercase text-slate-500">Total Assigned</span>
          <p className="mt-2 text-3xl font-extrabold text-navy-900">{stats.totalAssigned || 0}</p>
        </div>
        <div className="civic-card p-5 border-l-4 border-l-amber-500">
          <span className="text-xs font-bold uppercase text-slate-500">Pending & In Progress</span>
          <p className="mt-2 text-3xl font-extrabold text-amber-700">{stats.pending || 0}</p>
        </div>
        <div className="civic-card p-5 border-l-4 border-l-emerald-600">
          <span className="text-xs font-bold uppercase text-slate-500">Resolved / Completed</span>
          <p className="mt-2 text-3xl font-extrabold text-emerald-700">{stats.completed || 0}</p>
        </div>
      </div>

      {activeTab === 'profile' ? (
        <ProfileSettingsPanel showActivity />
      ) : loading ? (
        <TableSkeleton rows={4} />
      ) : (
        <div className="civic-card overflow-hidden">
          <div className="border-b border-slate-200 p-5">
            <h2 className="text-base font-bold text-navy-900">
              {activeTab === 'pending'
                ? 'Pending Field Tasks'
                : activeTab === 'completed'
                ? 'Completed Tasks'
                : 'All Assigned Complaints'}
            </h2>
          </div>

          {tasks.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No assigned complaints found in this view.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {tasks.map((task) => (
                <div
                  key={task._id}
                  className="flex flex-col gap-4 p-5 hover:bg-slate-50 transition sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-navy-900 px-2 py-0.5 font-mono text-xs font-bold text-white">
                        {task.complaintId}
                      </span>
                      <StatusBadge status={task.status} />
                      <PriorityBadge priority={task.priority} />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{task.title}</h3>
                    <p className="flex items-center gap-1.5 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5 text-teal-600" />
                      {task.location?.address} • Citizen: {task.citizen?.name}
                    </p>
                    {task.officialRemarks && (
                      <p className="text-xs text-teal-800 bg-teal-50 inline-block rounded px-2 py-1">
                        Latest Remark: {task.officialRemarks}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      to={`/track/${task.complaintId}`}
                      className="civic-btn-outline py-2 px-3 text-xs"
                    >
                      Details <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      onClick={() => openTaskModal(task)}
                      className="civic-btn-teal py-2 px-3 text-xs"
                    >
                      <Wrench className="h-3.5 w-3.5" /> Update Work
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Update Task Progress Modal */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div>
              <span className="font-mono text-xs font-bold text-teal-700">
                {selectedTask.complaintId}
              </span>
              <h3 className="text-lg font-extrabold text-navy-900">{selectedTask.title}</h3>
              <p className="text-xs text-slate-500 mt-1">{selectedTask.description}</p>
            </div>

            {feedback && (
              <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-700">
                {feedback}
              </div>
            )}

            <form onSubmit={handleUpdateTask} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
                  Work Progress Status
                </label>
                <select
                  value={updateForm.status}
                  onChange={(e) => setUpdateForm({ ...updateForm, status: e.target.value })}
                  className="civic-input"
                >
                  <option value="Assigned">Assigned (Scheduled)</option>
                  <option value="In Progress">In Progress (Crew on Site)</option>
                  <option value="Resolved">Resolved (Work Completed)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
                  Field Officer Remarks
                </label>
                <textarea
                  rows={3}
                  required
                  value={updateForm.remarks}
                  onChange={(e) => setUpdateForm({ ...updateForm, remarks: e.target.value })}
                  placeholder="Describe work performed, materials used, or completion notes..."
                  className="civic-input"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
                  Upload Completion Photographs (After Proof)
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-xs font-semibold text-slate-700 hover:border-teal-500">
                  <Upload className="h-4 w-4 text-teal-600" />
                  <span>
                    {completionFiles.length > 0
                      ? `${completionFiles.length} completion photo(s) selected`
                      : 'Select after-repair photographs (optional)'}
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setCompletionFiles(Array.from(e.target.files || []).slice(0, 5))}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setSelectedTask(null)}
                  className="civic-btn-outline"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="civic-btn-teal">
                  {saving ? 'Saving Update...' : 'Save Progress Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
