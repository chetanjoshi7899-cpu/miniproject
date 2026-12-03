import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FilePlus2,
  MapPin,
  CheckCircle2,
  Clock,
  Activity,
  FileText,
  ArrowRight,
  Construction,
  Trash2,
  Droplets,
  Lightbulb,
  Building2,
  TrafficCone,
  Trees,
  HelpCircle,
  ShieldCheck,
  Search,
} from 'lucide-react';
import api from '../services/api';
import { StatusBadge } from '../components/StatusBadge';

const CATEGORY_CARDS = [
  { name: 'Road Potholes & Damaged Roads', icon: Construction, dept: 'Public Works & Roads' },
  { name: 'Garbage Accumulation & Sanitation', icon: Trash2, dept: 'Sanitation & Waste' },
  { name: 'Water Leakage & Drainage', icon: Droplets, dept: 'Water & Drainage' },
  { name: 'Broken Streetlights', icon: Lightbulb, dept: 'Street Lighting' },
  { name: 'Damaged Public Infrastructure', icon: Building2, dept: 'Civic Infrastructure' },
  { name: 'Traffic Signal Problems', icon: TrafficCone, dept: 'Traffic Systems' },
  { name: 'Public Park Maintenance', icon: Trees, dept: 'Parks & Recreation' },
  { name: 'Other Civic Issues', icon: HelpCircle, dept: 'General Grievance Cell' },
];

export default function HomePage() {
  const [stats, setStats] = useState({ total: 0, resolved: 0, activeIssues: 0, inProgress: 0 });
  const [recentResolved, setRecentResolved] = useState([]);
  const [trackCode, setTrackCode] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/complaints/stats');
        setStats(data.stats);
        setRecentResolved(data.recentResolved || []);
      } catch {
        // Keep zero fallback on error
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-navy-900 via-navy-800 to-teal-800 text-white">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/15 px-3.5 py-1.5 text-xs font-semibold text-teal-200">
                <ShieldCheck className="h-4 w-4" />
                Transparent Municipal Governance & Public Accountability
              </div>
              <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl leading-[1.1]">
                Your Voice. <span className="text-teal-300">Your City.</span> Your Change.
              </h1>
              <p className="max-w-2xl text-base text-slate-200 sm:text-lg leading-relaxed">
                Report neighborhood potholes, sanitation issues, water leaks, and broken
                streetlights with exact map coordinates and photo evidence. Track every official
                step from submission to verified resolution.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/report"
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-teal-900/30 hover:bg-teal-400 transition"
                >
                  <FilePlus2 className="h-5 w-5" /> Report an Issue
                </Link>
                <Link
                  to="/map"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur hover:bg-white/20 transition"
                >
                  <MapPin className="h-5 w-5" /> Explore Complaints
                </Link>
              </div>

              {/* Quick Complaint ID Lookup */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (trackCode.trim()) {
                    window.location.href = `/track/${encodeURIComponent(trackCode.trim())}`;
                  }
                }}
                className="flex max-w-md items-center gap-2 pt-3"
              >
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={trackCode}
                    onChange={(e) => setTrackCode(e.target.value)}
                    placeholder="Enter Complaint ID (e.g. CL-2026-0001)"
                    className="w-full rounded-lg border border-white/20 bg-white/95 py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-400"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-700 transition border border-white/20"
                >
                  Track
                </button>
              </form>
            </div>

            {/* Live Impact Metrics Panel */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-md shadow-2xl">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-teal-200">
                    Live Civic Metrics
                  </h2>
                  <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                    Database Live
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-white p-4 text-slate-900 shadow-sm">
                    <div className="flex items-center justify-between text-navy-700">
                      <span className="text-xs font-semibold uppercase">Total Reported</span>
                      <FileText className="h-4 w-4 text-navy-600" />
                    </div>
                    <p className="mt-2 text-3xl font-extrabold text-navy-900">
                      {loading ? '—' : stats.total}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">Verified public tickets</p>
                  </div>

                  <div className="rounded-xl bg-white p-4 text-slate-900 shadow-sm">
                    <div className="flex items-center justify-between text-emerald-700">
                      <span className="text-xs font-semibold uppercase">Resolved</span>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    </div>
                    <p className="mt-2 text-3xl font-extrabold text-emerald-700">
                      {loading ? '—' : stats.resolved}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">Completed with proof</p>
                  </div>

                  <div className="rounded-xl bg-white p-4 text-slate-900 shadow-sm">
                    <div className="flex items-center justify-between text-amber-700">
                      <span className="text-xs font-semibold uppercase">Active Issues</span>
                      <Clock className="h-4 w-4 text-amber-600" />
                    </div>
                    <p className="mt-2 text-3xl font-extrabold text-amber-700">
                      {loading ? '—' : stats.activeIssues}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">Awaiting / under action</p>
                  </div>

                  <div className="rounded-xl bg-white p-4 text-slate-900 shadow-sm">
                    <div className="flex items-center justify-between text-teal-700">
                      <span className="text-xs font-semibold uppercase">In Progress</span>
                      <Activity className="h-4 w-4 text-teal-600" />
                    </div>
                    <p className="mt-2 text-3xl font-extrabold text-teal-700">
                      {loading ? '—' : stats.inProgress}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">Field teams deployed</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-teal-700">
            Simple & Accountable Process
          </span>
          <h2 className="mt-2 text-3xl font-extrabold text-navy-900">How CivicLens Works</h2>
          <p className="mt-3 text-sm text-slate-600">
            Every grievance follows a transparent, audited 6-stage lifecycle powered by
            deterministic routing rules and verified completion evidence.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
          {[
            {
              step: '01',
              title: 'Pin Location & Report',
              desc: 'Use automatic GPS or drop a map pin, attach photos, and select your issue category.',
            },
            {
              step: '02',
              title: 'Duplicate & Rule Check',
              desc: 'Nearby open issues are surfaced automatically so neighbors can upvote instead of duplicating.',
            },
            {
              step: '03',
              title: 'Department Dispatch',
              desc: 'Administrators review priority rules, assign the suggested municipal department, and dispatch staff.',
            },
            {
              step: '04',
              title: 'Before & After Proof',
              desc: 'Field officers upload completion photographs and mark resolved with full public audit history.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="civic-card p-6 hover:border-teal-400 hover:shadow-md group"
            >
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-navy-50 text-sm font-extrabold text-navy-800 group-hover:bg-teal-600 group-hover:text-white transition">
                {item.step}
              </div>
              <h3 className="text-base font-bold text-navy-900">{item.title}</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Supported Categories */}
      <section className="bg-slate-50 border-y border-slate-200 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-teal-700">
                Civic Categories
              </span>
              <h2 className="mt-1 text-3xl font-extrabold text-navy-900">
                Problems You Can Report
              </h2>
            </div>
            <Link
              to="/map"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800"
            >
              View All on Map <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORY_CARDS.map((cat) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.name}
                  to={`/map?category=${encodeURIComponent(cat.name)}`}
                  className="civic-card p-5 flex items-start gap-3.5 hover:border-teal-500 hover:shadow-md"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-navy-900 leading-snug">{cat.name}</h3>
                    <p className="mt-1 text-xs text-slate-500">Routed to: {cat.dept}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Recently Resolved */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-teal-700">
              Verified Outcomes
            </span>
            <h2 className="mt-1 text-3xl font-extrabold text-navy-900">
              Recently Resolved in Your City
            </h2>
          </div>
          <Link to="/track" className="civic-btn-outline">
            Search All Complaints
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          {recentResolved.length === 0 ? (
            <div className="col-span-full civic-card p-8 text-center text-sm text-slate-500">
              No resolved complaints recorded yet. Submit or resolve a complaint to see verified outcomes.
            </div>
          ) : (
            recentResolved.map((item) => (
              <Link
                key={item._id}
                to={`/track/${item.complaintId}`}
                className="civic-card p-5 flex flex-col justify-between hover:border-teal-500 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="text-xs font-bold text-navy-800 bg-navy-50 px-2 py-0.5 rounded">
                      {item.complaintId}
                    </span>
                    <StatusBadge status={item.status} />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 line-clamp-2">{item.title}</h3>
                  <p className="mt-2 text-xs text-slate-500">{item.category}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                  <span className="truncate">{item.location?.ward || item.location?.address}</span>
                  <span className="font-semibold text-teal-700 shrink-0 ml-2">View Proof →</span>
                </div>
              </Link>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
