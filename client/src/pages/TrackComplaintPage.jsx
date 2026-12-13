import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Search,
  ThumbsUp,
  MapPin,
  Building2,
  UserCheck,
  Clock,
  MessageSquare,
  Send,
  Image as ImageIcon,
  CheckCircle2,
} from 'lucide-react';
import ComplaintMap from '../components/ComplaintMap';
import BeforeAfterSlider from '../components/BeforeAfterSlider';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';
import { TableSkeleton } from '../components/SkeletonLoader';
import { COMPLAINT_STATUSES } from '../constants/civicData';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';


export default function TrackComplaintPage() {
  const { complaintId: paramId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [searchId, setSearchId] = useState(paramId || '');
  const [recentList, setRecentList] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const BACKEND_ORIGIN = 'https://civiclens-backend-zyyd.onrender.com';

const getImageUrl = (url) => {
  if (!url) return '';

  try {
    const parsedUrl = new URL(url, BACKEND_ORIGIN);

    if (parsedUrl.pathname.startsWith('/uploads/')) {
      return `${BACKEND_ORIGIN}${parsedUrl.pathname}${parsedUrl.search}`;
    }

    return parsedUrl.href;
  } catch {
    return `${BACKEND_ORIGIN}/${String(url).replace(/^\/+/, '')}`;
  }
};


  const loadComplaint = useCallback(async (id) => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/complaints/${encodeURIComponent(id.trim())}`);
      setData(res.data);
    } catch (err) {
      setData(null);
      setError(err.response?.data?.message || 'Complaint not found.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/complaints');
        setRecentList((res.data.complaints || []).slice(0, 6));
      } catch {
        // ignore
      }
    })();
  }, []);

  useEffect(() => {
    if (paramId) {
      setSearchId(paramId);
      loadComplaint(paramId);
    } else {
      setData(null);
    }
  }, [paramId, loadComplaint]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchId.trim()) return;
    navigate(`/track/${encodeURIComponent(searchId.trim().toUpperCase())}`);
  };

  const handleUpvote = async () => {
    if (!user) {
      toast.info('Please sign in to upvote complaints.');
      navigate('/auth');
      return;
    }
    try {
      const res = await api.post(`/complaints/${data.complaint._id}/upvote`);
      setData((prev) => ({
        ...prev,
        complaint: {
          ...prev.complaint,
          upvoteCount: res.data.upvoteCount,
          hasUpvoted: res.data.hasUpvoted,
          priority: res.data.priority,
        },
      }));
      toast.success(res.data.hasUpvoted ? 'Complaint supported!' : 'Upvote removed.');
    } catch {
      toast.error('Failed to update upvote.');
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.info('Please sign in to post comments.');
      navigate('/auth');
      return;
    }
    if (!commentText.trim()) return;
    setPostingComment(true);
    try {
      const res = await api.post(`/complaints/${data.complaint._id}/comments`, {
        message: commentText.trim(),
      });
      setData((prev) => ({
        ...prev,
        comments: [...prev.comments, res.data.comment],
      }));
      setCommentText('');
      toast.success('Comment posted.');
    } catch {
      toast.error('Unable to post comment.');
    } finally {
      setPostingComment(false);
    }
  };

  const complaint = data?.complaint;
  const activeStepIndex = complaint ? COMPLAINT_STATUSES.indexOf(complaint.status) : -1;

  return (
    <div className="bg-slate-50 py-10 px-4 min-h-[75vh]">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Search Bar */}
        <div className="civic-card p-6 bg-gradient-to-r from-navy-900 to-navy-800 text-white">
          <h1 className="text-2xl font-extrabold">Track Complaint Progress</h1>
          <p className="mt-1 text-sm text-slate-300">
            Search using your unique Complaint ID (e.g.{' '}
            <span className="font-mono text-teal-300">CL-2026-0001</span>) to inspect status
            history, remarks, and before-and-after photos.
          </p>
          <form onSubmit={handleSearch} className="mt-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                placeholder="Enter Complaint ID (e.g. CL-2026-0001)"
                className="w-full rounded-lg border border-white/20 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-400"
              />
            </div>
            <button type="submit" className="civic-btn-teal px-6">
              Track Complaint
            </button>
          </form>

          {recentList.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-300">Quick inspect:</span>
              {recentList.map((item) => (
                <Link
                  key={item._id}
                  to={`/track/${item.complaintId}`}
                  className="rounded-md bg-white/10 px-2.5 py-1 font-mono text-teal-200 hover:bg-white/20 transition"
                >
                  {item.complaintId}
                </Link>
              ))}
            </div>
          )}
        </div>

        {loading && <TableSkeleton rows={5} />}

        {error && (
          <div className="civic-card border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
            {error}
          </div>
        )}

        {complaint && (
          <div className="space-y-6">
            {/* Header Summary */}
            <div className="civic-card p-6 space-y-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-lg bg-navy-900 px-3 py-1 font-mono text-sm font-bold text-white">
                      {complaint.complaintId}
                    </span>
                    <StatusBadge status={complaint.status} />
                    <PriorityBadge priority={complaint.priority} />
                  </div>
                  <h2 className="text-2xl font-extrabold text-navy-900">{complaint.title}</h2>
                  <p className="text-xs text-slate-500">
                    Reported by <strong>{complaint.citizen?.name || 'Citizen'}</strong> on{' '}
                    {new Date(complaint.createdAt).toLocaleString()} • Category:{' '}
                    <strong>{complaint.category}</strong>
                  </p>
                </div>

                <button
                  onClick={handleUpvote}
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition shrink-0 ${
                    complaint.hasUpvoted
                      ? 'border-teal-600 bg-teal-600 text-white'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <ThumbsUp className="h-4 w-4" />
                  {complaint.hasUpvoted ? 'Supported' : 'Upvote Issue'} ({complaint.upvoteCount})
                </button>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 rounded-xl p-4 border border-slate-200">
                {complaint.description}
              </p>

              {/* 6-Stage Progress Stepper */}
              <div className="pt-2">
                <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Official 6-Stage Resolution Workflow
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  {COMPLAINT_STATUSES.map((step, idx) => {
                    const completed = idx <= activeStepIndex;
                    const current = idx === activeStepIndex;
                    return (
                      <div
                        key={step}
                        className={`rounded-xl border p-3 text-center transition ${
                          current
                            ? 'border-teal-600 bg-teal-50 ring-2 ring-teal-500/20'
                            : completed
                            ? 'border-emerald-200 bg-emerald-50/70'
                            : 'border-slate-200 bg-white opacity-60'
                        }`}
                      >
                        <div className="flex justify-center mb-1.5">
                          <CheckCircle2
                            className={`h-5 w-5 ${
                              current
                                ? 'text-teal-600'
                                : completed
                                ? 'text-emerald-600'
                                : 'text-slate-300'
                            }`}
                          />
                        </div>
                        <p className="text-xs font-bold text-navy-900">{step}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Department, Location & Remarks */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5 space-y-6">
                <div className="civic-card p-5 space-y-4">
                  <h3 className="text-base font-bold text-navy-900">Assignment & Location</h3>
                  <div className="space-y-3 text-sm">
                    <div className="flex items-start gap-2.5">
                      <Building2 className="h-4 w-4 text-teal-600 mt-0.5 shrink-0" />
                      <div>
                        <span className="text-xs text-slate-500 block">Assigned Department</span>
                        <span className="font-semibold text-navy-900">
                          {complaint.assignedDepartment?.name ||
                            `${complaint.suggestedDepartment?.name || 'Pending Assignment'} (Suggested)`}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <UserCheck className="h-4 w-4 text-teal-600 mt-0.5 shrink-0" />
                      <div>
                        <span className="text-xs text-slate-500 block">Assigned Field Officer</span>
                        <span className="font-semibold text-navy-900">
                          {complaint.assignedStaff?.user?.name
                            ? `${complaint.assignedStaff.user.name} (${complaint.assignedStaff.employeeId})`
                            : 'Not yet dispatched'}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <MapPin className="h-4 w-4 text-teal-600 mt-0.5 shrink-0" />
                      <div>
                        <span className="text-xs text-slate-500 block">Location</span>
                        <span className="font-semibold text-slate-800">
                          {complaint.location?.address}
                          {complaint.location?.ward ? ` (${complaint.location.ward})` : ''}
                        </span>
                      </div>
                    </div>
                    {complaint.officialRemarks && (
                      <div className="rounded-lg bg-teal-50 border border-teal-200 p-3 text-xs text-teal-900">
                        <strong className="block mb-0.5">Latest Official Remark:</strong>
                        {complaint.officialRemarks}
                      </div>
                    )}
                    <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
                      <strong>Priority Rule:</strong> {complaint.priorityReason}
                    </div>
                  </div>
                </div>

                <div className="civic-card p-4">
                  <h3 className="mb-3 text-sm font-bold text-navy-900">Issue Pinpoint</h3>
                  <ComplaintMap
                    complaints={[complaint]}
                    center={[complaint.location.coordinates.lat, complaint.location.coordinates.lng]}
                    zoom={15}
                    height="240px"
                  />
                </div>
              </div>

              {/* Right: Photos, Timeline & Comments */}
              <div className="lg:col-span-7 space-y-6">
                <div className="civic-card p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="h-5 w-5 text-teal-600" />
                    <h3 className="text-base font-bold text-navy-900">Before & After Photographs</h3>
                    {complaint.beforeImages?.length > 0 &&
  complaint.afterImages?.length > 0 && (
    <div className="space-y-2">
      <h4 className="text-sm font-semibold text-slate-700">
        Interactive Before & After Comparison
      </h4>

      <BeforeAfterSlider
        beforeImage={getImageUrl(complaint.beforeImages[0].url)}
        afterImage={getImageUrl(complaint.afterImages[0].url)}
      />
    </div>
  )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <span className="mb-2 inline-block rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
                        BEFORE (Citizen Evidence)
                      </span>
                      {complaint.beforeImages?.length > 0 ? (
                        <div className="space-y-2">
                          {complaint.beforeImages.map((img, i) => (
                           <img
  key={i}
  src={getImageUrl(img.url)}
  alt="Before evidence"
  loading="lazy"
  className="w-full h-44 object-cover rounded-lg border border-slate-200"
/>
                          ))}
                        </div>
                      ) : (
                        <div className="flex h-36 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-400">
                          No citizen photos uploaded
                        </div>
                      )}
                    </div>

                    <div>
                      <span className="mb-2 inline-block rounded bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                        AFTER (Completion Proof)
                      </span>
                      {complaint.afterImages?.length > 0 ? (
                        <div className="space-y-2">
                          {complaint.afterImages.map((img, i) => (
                            <img
  key={i}
  src={getImageUrl(img.url)}
  alt="After completion proof"
  loading="lazy"
  className="w-full h-44 object-cover rounded-lg border border-emerald-200"
/>
                          ))}
                        </div>
                      ) : (
                        <div className="flex h-36 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-400">
                          Pending completion upload by department staff
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="civic-card p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <Clock className="h-5 w-5 text-teal-600" />
                    <h3 className="text-base font-bold text-navy-900">Complaint History Timeline</h3>
                  </div>
                  <div className="space-y-4 border-l-2 border-teal-200 pl-4 ml-2">
                    {(data.history || []).map((h) => (
                      <div key={h._id} className="relative">
                        <span className="absolute -left-[23px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-teal-600" />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-bold text-navy-900">
                            {h.previousStatus ? `${h.previousStatus} → ${h.newStatus}` : h.newStatus}
                          </span>
                          <span className="text-xs text-slate-400">
                            {new Date(h.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">{h.remarks}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Updated by {h.updatedByName} ({h.updatedByRole})
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="civic-card p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5 text-teal-600" />
                    <h3 className="text-base font-bold text-navy-900">
                      Public Comments & Official Updates ({data.comments?.length || 0})
                    </h3>
                  </div>

                  <div className="space-y-3 max-h-72 overflow-y-auto">
                    {data.comments?.length === 0 ? (
                      <p className="text-xs text-slate-500">No comments yet. Add an update below.</p>
                    ) : (
                      data.comments.map((c) => (
                        <div
                          key={c._id}
                          className={`rounded-xl border p-3.5 text-sm ${
                            c.isOfficial
                              ? 'border-teal-200 bg-teal-50/50'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-navy-900 text-xs">{c.authorName}</span>
                              {c.isOfficial && (
                                <span className="rounded bg-teal-700 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                                  Official ({c.authorRole})
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-400">
                              {new Date(c.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs text-slate-700 leading-relaxed">{c.message}</p>
                        </div>
                      ))
                    )}
                  </div>

                  <form onSubmit={handleCommentSubmit} className="flex gap-2 pt-2 border-t border-slate-100">
                    <input
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder={
                        user
                          ? 'Add a comment or field update...'
                          : 'Sign in to add a comment or update...'
                      }
                      className="civic-input flex-1"
                    />
                    <button
                      type="submit"
                      disabled={postingComment}
                      className="civic-btn-primary shrink-0"
                    >
                      <Send className="h-4 w-4" /> Post
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
const BACKEND_ORIGIN = 'https://civiclens-backend-zyyd.onrender.com';

const getImageUrl = (url) => {
  if (!url) return '';

  try {
    const parsedUrl = new URL(url, BACKEND_ORIGIN);

    // Force uploaded images to load from the backend
    if (parsedUrl.pathname.startsWith('/uploads/')) {
      return `${BACKEND_ORIGIN}${parsedUrl.pathname}${parsedUrl.search}${parsedUrl.hash}`;
    }

    return parsedUrl.href;
  } catch {
    return `${BACKEND_ORIGIN}/${String(url).replace(/^\/+/, '')}`;
  }
};

