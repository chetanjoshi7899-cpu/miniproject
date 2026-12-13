import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ShieldCheck, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import api from '../services/api';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();

  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('Verifying your email address...');

  useEffect(() => {
    const verifyEmail = async () => {
      const token = searchParams.get('token');

      if (!token) {
        setStatus('error');
        setMessage('Verification token is missing.');
        return;
      }

      try {
        const { data } = await api.post('/auth/verify-email', { token });

        setStatus('success');
        setMessage(data.message || 'Email verified successfully! You can now log in.');
      } catch (err) {
        setStatus('error');
        setMessage(
          err.response?.data?.message ||
          'Email verification failed. Please try again.'
        );
      }
    };

    verifyEmail();
  }, [searchParams]);

  return (
    <div className="min-h-[calc(100vh-120px)] flex items-center justify-center bg-slate-50 px-4 py-10">
      <div className="civic-card w-full max-w-md p-8 text-center">

        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-800 text-white">
          <ShieldCheck className="h-9 w-9" />
        </div>

        <h1 className="text-2xl font-extrabold text-navy-900 mb-3">
          Email Verification
        </h1>

        <div className="mb-5 flex justify-center">
          {status === 'loading' && (
            <Loader2 className="h-10 w-10 animate-spin text-teal-600" />
          )}

          {status === 'success' && (
            <CheckCircle2 className="h-10 w-10 text-emerald-600" />
          )}

          {status === 'error' && (
            <AlertCircle className="h-10 w-10 text-red-600" />
          )}
        </div>

        <p className="text-sm text-slate-600 mb-6">
          {message}
        </p>

        {status === 'success' && (
          <Link
            to="/auth"
            className="civic-btn-primary inline-block w-full py-3"
          >
            Go to Login
          </Link>
        )}

        {status === 'error' && (
          <Link
            to="/auth"
            className="civic-btn-outline inline-block w-full py-3"
          >
            Back to Login
          </Link>
        )}

      </div>
    </div>
  );
}