import React, { useState, useEffect } from 'react';
import { User, Lock, Save, KeyRound, History } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function ProfileSettingsPanel({ showActivity = true }) {
  const { user, updateUserLocal } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
  });
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [activities, setActivities] = useState([]);

  useEffect(() => {
    setProfile({
      name: user?.name || '',
      phone: user?.phone || '',
      address: user?.address || '',
    });
  }, [user]);

  useEffect(() => {
    if (!showActivity) return;
    (async () => {
      try {
        const { data } = await api.get('/auth/activity');
        setActivities(data.activities || []);
      } catch {
        // ignore
      }
    })();
  }, [showActivity]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.patch('/auth/profile', profile);
      updateUserLocal(data.user);
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      const { data } = await api.patch('/auth/change-password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success(data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const cardClass =
    'rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4';
  const inputClass =
    'w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Profile Form */}
        <form onSubmit={handleSaveProfile} className={cardClass}>
          <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
            <User className="h-5 w-5 text-teal-600" />
            <div>
              <h2 className="text-base font-bold text-navy-900 dark:text-white">
                Account Profile
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Role: <span className="uppercase font-semibold text-teal-600">{user?.role}</span> •{' '}
                {user?.email}
              </p>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
              Full Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
              Phone Number
            </label>
            <input
              type="text"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              placeholder="+1-555-0100"
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
              Locality / Office Address
            </label>
            <input
              type="text"
              value={profile.address}
              onChange={(e) => setProfile({ ...profile, address: e.target.value })}
              placeholder="Ward or Municipal Zone"
              className={inputClass}
            />
          </div>

          <button type="submit" disabled={savingProfile} className="civic-btn-teal">
            <Save className="h-4 w-4" />
            {savingProfile ? 'Saving Changes...' : 'Save Profile'}
          </button>
        </form>

        {/* Password Change Form */}
        <form onSubmit={handleChangePassword} className={cardClass}>
          <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
            <Lock className="h-5 w-5 text-teal-600" />
            <div>
              <h2 className="text-base font-bold text-navy-900 dark:text-white">
                Security & Password
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Requires 8+ chars with uppercase, lowercase, and a number
              </p>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
              Current Password
            </label>
            <input
              type="password"
              required
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
              New Password
            </label>
            <input
              type="password"
              required
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              value={passwords.confirmPassword}
              onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
              className={inputClass}
            />
          </div>

          <button type="submit" disabled={savingPassword} className="civic-btn-primary">
            <KeyRound className="h-4 w-4" />
            {savingPassword ? 'Updating Password...' : 'Update Password'}
          </button>
        </form>
      </div>

      {showActivity && (
        <div className={cardClass}>
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <History className="h-5 w-5 text-teal-600" />
            <h3 className="text-base font-bold text-navy-900 dark:text-white">
              My Recent Activity History
            </h3>
          </div>
          {activities.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No recorded activity yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
              {activities.map((a) => (
                <div key={a._id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <span className="inline-block rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-mono text-[10px] font-bold text-navy-800 dark:text-teal-300 mr-2">
                      {a.actionType}
                    </span>
                    <span className="text-slate-700 dark:text-slate-200">{a.summary}</span>
                  </div>
                  <span className="text-slate-400 shrink-0">
                    {new Date(a.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
