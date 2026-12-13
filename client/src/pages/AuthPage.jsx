import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  Mail,
  User,
  Phone,
  MapPin,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function AuthPage() {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [regData, setRegData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    password: '',
    confirmPassword: '',
  });
  const [forgotStep, setForgotStep] = useState(1);
  const [forgotData, setForgotData] = useState({
    email: '',
    resetCode: '',
    newPassword: '',
    devHintCode: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, register, getDashboardPath } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const passwordChecks = {
    length: regData.password.length >= 8,
    upper: /[A-Z]/.test(regData.password),
    lower: /[a-z]/.test(regData.password),
    number: /[0-9]/.test(regData.password),
  };
  const isPasswordValid = Object.values(passwordChecks).every(Boolean);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedUser = await login(loginData.email, loginData.password);
      toast.success(`Signed in as ${loggedUser.name}`);
      const from = location.state?.from;
      navigate(from || getDashboardPath(loggedUser.role), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isPasswordValid) {
      return setError('Password does not meet all security requirements.');
    }
    if (regData.password !== regData.confirmPassword) {
      return setError('Passwords do not match.');
    }
    setSubmitting(true);
    try {
            const result = await register({
        name: regData.name,
        email: regData.email,
        phone: regData.phone,
        address: regData.address,
        password: regData.password,
      });

      setSuccess(
        result.message || 'Registration successful. Please check your email to verify your account.'
      );

      setMode('login');
      setLoginData((prev) => ({
        ...prev,
        email: regData.email,
        password: '',
      }));

      toast.success('Registration successful! Check your email.');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: forgotData.email });
      setSuccess(data.message);
      setForgotData((prev) => ({
        ...prev,
        devHintCode: data.devResetCode || '',
        resetCode: data.devResetCode || prev.resetCode,
      }));
      setForgotStep(2);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not initiate password reset.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        email: forgotData.email,
        resetCode: forgotData.resetCode,
        newPassword: forgotData.newPassword,
      });
      setSuccess(data.message);
      toast.success('Password updated. Please sign in.');
      setMode('login');
      setForgotStep(1);
    } catch (err) {
      setError(err.response?.data?.message || 'Password reset failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-120px)] bg-slate-50 py-10 px-4">
      <div className="mx-auto max-w-5xl grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Left: Citizen & Staff Auth Card */}
        <div className="lg:col-span-7 civic-card p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-800 text-white">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-navy-900">Citizen & Staff Portal</h1>
              <p className="text-xs text-slate-500">
                Sign in to report civic issues, track tickets, or manage department tasks
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-100 p-1 mb-6">
            {[
              { id: 'login', label: 'Sign In' },
              { id: 'register', label: 'Citizen Sign Up' },
              { id: 'forgot', label: 'Forgot Password' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id);
                  setError('');
                  setSuccess('');
                }}
                className={`rounded-lg py-2 text-xs sm:text-sm font-semibold transition ${
                  mode === tab.id
                    ? 'bg-white text-navy-900 shadow-sm'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={loginData.email}
                    onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                    placeholder="you@example.com"
                    className="civic-input pl-10"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={loginData.password}
                    onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                    placeholder="••••••••"
                    className="civic-input pl-10"
                  />
                </div>
              </div>

              <button type="submit" disabled={submitting} className="civic-btn-primary w-full py-3">
                {submitting ? 'Signing In...' : 'Sign In to Dashboard'}
              </button>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-700">
                    Full Name *
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={regData.name}
                      onChange={(e) => setRegData({ ...regData, name: e.target.value })}
                      placeholder="Aarav Mehta"
                      className="civic-input pl-9"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-700">
                    Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={regData.email}
                      onChange={(e) => setRegData({ ...regData, email: e.target.value })}
                      placeholder="citizen@example.com"
                      className="civic-input pl-9"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-700">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="tel"
                      value={regData.phone}
                      onChange={(e) => setRegData({ ...regData, phone: e.target.value })}
                      placeholder="+1-555-0199"
                      className="civic-input pl-9"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-700">
                    Locality / Ward
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={regData.address}
                      onChange={(e) => setRegData({ ...regData, address: e.target.value })}
                      placeholder="Ward 12, MG Road"
                      className="civic-input pl-9"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-700">
                    Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={regData.password}
                    onChange={(e) => setRegData({ ...regData, password: e.target.value })}
                    placeholder="Create strong password"
                    className="civic-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-700">
                    Confirm Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={regData.confirmPassword}
                    onChange={(e) => setRegData({ ...regData, confirmPassword: e.target.value })}
                    placeholder="Re-enter password"
                    className="civic-input"
                  />
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 grid grid-cols-2 gap-1.5 text-xs">
                <span className={passwordChecks.length ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                  {passwordChecks.length ? '✓' : '○'} 8+ characters
                </span>
                <span className={passwordChecks.upper ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                  {passwordChecks.upper ? '✓' : '○'} Uppercase letter
                </span>
                <span className={passwordChecks.lower ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                  {passwordChecks.lower ? '✓' : '○'} Lowercase letter
                </span>
                <span className={passwordChecks.number ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                  {passwordChecks.number ? '✓' : '○'} At least 1 number
                </span>
              </div>

              <button type="submit" disabled={submitting} className="civic-btn-teal w-full py-3">
                {submitting ? 'Creating Account...' : 'Create Citizen Account'}
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <div className="space-y-4">
              {forgotStep === 1 ? (
                <form onSubmit={handleRequestReset} className="space-y-4">
                  <p className="text-sm text-slate-600">
                    Enter your registered email address to receive a 6-digit verification reset code.
                  </p>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase text-slate-700">
                      Registered Email
                    </label>
                    <input
                      type="email"
                      required
                      value={forgotData.email}
                      onChange={(e) => setForgotData({ ...forgotData, email: e.target.value })}
                      placeholder="you@example.com"
                      className="civic-input"
                    />
                  </div>
                  <button type="submit" disabled={submitting} className="civic-btn-primary w-full py-3">
                    {submitting ? 'Generating Code...' : 'Generate Reset Code'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetPassword} className="space-y-4">
                  {forgotData.devHintCode && (
                    <div className="rounded-lg border border-teal-200 bg-teal-50 p-3 text-xs text-teal-900">
                      <strong>Verification Code:</strong> {forgotData.devHintCode} (auto-filled below)
                    </div>
                  )}
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase text-slate-700">
                      6-Digit Reset Code
                    </label>
                    <div className="relative">
                      <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        required
                        value={forgotData.resetCode}
                        onChange={(e) => setForgotData({ ...forgotData, resetCode: e.target.value })}
                        className="civic-input pl-9"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase text-slate-700">
                      New Strong Password
                    </label>
                    <input
                      type="password"
                      required
                      value={forgotData.newPassword}
                      onChange={(e) => setForgotData({ ...forgotData, newPassword: e.target.value })}
                      placeholder="8+ chars with upper, lower & number"
                      className="civic-input"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setForgotStep(1)}
                      className="civic-btn-outline"
                    >
                      Back
                    </button>
                    <button type="submit" disabled={submitting} className="civic-btn-teal flex-1">
                      {submitting ? 'Resetting...' : 'Update Password'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Right: Portal Information & Separate Admin Entry */}
        <div className="lg:col-span-5 space-y-4">
          <div className="civic-card p-6 space-y-4">
            <h2 className="text-base font-bold text-navy-900">Citizen & Staff Services</h2>
            <ul className="space-y-2.5 text-xs text-slate-600 leading-relaxed">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                <span>Report civic problems with GPS coordinates and multi-photo uploads.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                <span>Track official progress stages and receive status notifications.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                <span>Manage your profile, password, and view personal activity history.</span>
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-slate-800 bg-navy-900 p-6 text-white space-y-3 shadow-md">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="h-5 w-5 text-teal-400" />
              <h3 className="text-sm font-bold">Municipal Administrator?</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Administrators sign in through the dedicated, role-protected Admin Console to manage
              users, analytics, assignments, and audit logs.
            </p>
            <Link
              to="/admin/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-500 transition"
            >
              Go to Admin Portal →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
