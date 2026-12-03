import React, { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Search, LocateFixed, ThumbsUp, ExternalLink, Filter } from 'lucide-react';
import ComplaintMap from '../components/ComplaintMap';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';
import { TableSkeleton } from '../components/SkeletonLoader';
import { CATEGORIES, COMPLAINT_STATUSES } from '../constants/civicData';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function PublicMapPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [complaints, setComplaints] = useState([]);
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [status, setStatus] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [search, setSearch] = useState('');
  const [nearMe, setNearMe] = useState(false);
  const [userCoords, setUserCoords] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const params = { sort: sortBy };
      if (category !== 'All') params.category = category;
      if (status !== 'All') params.status = status;
      if (search.trim()) params.search = search.trim();
      if (nearMe && userCoords) {
        params.lat = userCoords.lat;
        params.lng = userCoords.lng;
        params.radiusKm = 5;
        params.sort = 'nearest';
      }
      const { data } = await api.get('/complaints', { params });
      setComplaints(data.complaints || []);
    } catch {
      toast.error('Unable to load complaints.');
    } finally {
      setLoading(false);
    }
  }, [category, status, sortBy, search, nearMe, userCoords, toast]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const toggleNearMe = () => {
    if (nearMe) {
      setNearMe(false);
      return;
    }
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported in your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setNearMe(true);
        toast.info('Showing complaints within 5 km of your location.');
      },
      () => {
        toast.error('Location permission is needed to filter nearby complaints.');
      }
    );
  };

  const handleUpvote = async (complaintId) => {
    if (!user) {
      toast.info('Please sign in to upvote complaints.');
      navigate('/auth');
      return;
    }
    try {
      const { data } = await api.post(`/complaints/${complaintId}/upvote`);
      setComplaints((prev) =>
        prev.map((c) =>
          c._id === complaintId
            ? { ...c, upvoteCount: data.upvoteCount, hasUpvoted: data.hasUpvoted, priority: data.priority }
            : c
        )
      );
      toast.success(data.hasUpvoted ? 'Complaint upvoted!' : 'Upvote removed.');
    } catch {
      toast.error('Failed to update upvote.');
    }
  };

  return (
    <div className="bg-slate-50 py-8 px-4">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-teal-700">
              OpenStreetMap Civic Explorer
            </span>
            <h1 className="mt-1 text-3xl font-extrabold text-navy-900">Public Complaint Map</h1>
            <p className="text-sm text-slate-600">
              Click any pin to inspect complaint status, upvote community priorities, or view full history.
            </p>
          </div>
          <Link to="/report" className="civic-btn-teal shrink-0">
            + Report New Issue
          </Link>
        </div>

        {/* Filters */}
        <div className="civic-card p-4 grid grid-cols-1 gap-3 md:grid-cols-12 items-center">
          <div className="md:col-span-4 relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, ID, street, ward..."
              className="civic-input pl-9"
            />
          </div>
          <div className="md:col-span-2">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="civic-input">
              <option value="All">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="civic-input">
              <option value="All">All Statuses</option>
              {COMPLAINT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="civic-input">
              <option value="newest">Sort: Newest</option>
              <option value="upvotes">Sort: Most Upvoted</option>
              <option value="priority">Sort: Highest Priority</option>
              <option value="oldest">Sort: Oldest</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <button
              type="button"
              onClick={toggleNearMe}
              className={`w-full inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-semibold transition ${
                nearMe
                  ? 'border-teal-600 bg-teal-600 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <LocateFixed className="h-4 w-4" />
              {nearMe ? 'Near Me (5km)' : 'Near Me'}
            </button>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs font-medium text-slate-600">
          <div className="flex flex-wrap items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-amber-500" /> Pending / Assigned
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-teal-600" /> In Progress
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-emerald-500" /> Resolved / Closed
            </span>
          </div>
          <span className="inline-flex items-center gap-1 font-semibold text-navy-800">
            <Filter className="h-3.5 w-3.5" /> Showing {complaints.length} complaints
          </span>
        </div>

        {/* Map + Side List */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ComplaintMap
              complaints={complaints}
              center={userCoords ? [userCoords.lat, userCoords.lng] : undefined}
              height="540px"
              onUpvote={handleUpvote}
            />
          </div>

          <div className="lg:col-span-5 civic-card flex flex-col max-h-[540px]">
            <div className="border-b border-slate-200 p-4">
              <h2 className="text-sm font-bold text-navy-900">Reported Issues List</h2>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
              {loading ? (
                <div className="p-4">
                  <TableSkeleton rows={4} />
                </div>
              ) : complaints.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  No complaints match your current filter selection.
                </div>
              ) : (
                complaints.map((c) => (
                  <div key={c._id} className="p-4 space-y-2 hover:bg-slate-50 transition">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-navy-800 bg-navy-50 px-2 py-0.5 rounded">
                        {c.complaintId}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <StatusBadge status={c.status} />
                        <PriorityBadge priority={c.priority} />
                      </div>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{c.title}</h3>
                    <p className="text-xs text-slate-500">
                      {c.category} • {c.location?.address}
                      {c.distanceKm !== undefined && ` (${c.distanceKm} km away)`}
                    </p>
                    <div className="flex items-center justify-between pt-1">
                      <button
                        onClick={() => handleUpvote(c._id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                          c.hasUpvoted
                            ? 'bg-teal-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" /> Support ({c.upvoteCount})
                      </button>
                      <Link
                        to={`/track/${c.complaintId}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
                      >
                        View Timeline <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
