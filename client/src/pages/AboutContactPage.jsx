import React, { useState } from 'react';
import { ShieldCheck, Users, Eye, Send, ChevronDown, CheckCircle2, Star } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

const FAQS = [
  {
    q: 'How does CivicLens route my complaint without AI?',
    a: 'CivicLens uses transparent, deterministic category-to-department mapping rules and keyword/upvote priority thresholds. Every decision is auditable and shown on your complaint tracking page.',
  },
  {
    q: 'What happens if someone already reported the same issue nearby?',
    a: 'Before final submission, CivicLens checks for active complaints in the same category within 500 meters. You can upvote the existing report to boost its urgency instead of creating duplicates.',
  },
  {
    q: 'How do I verify that an issue was genuinely fixed?',
    a: 'Department staff upload completion ("After") photographs when marking a complaint as Resolved, alongside timestamped status history and official remarks.',
  },
  {
    q: 'Who can remove a complaint?',
    a: 'Only authorized Municipal Administrators can remove duplicate or inappropriate reports, and they are required to record an official audit reason visible to the reporter.',
  },
];

export default function AboutContactPage() {
  const toast = useToast();
  const [openFaq, setOpenFaq] = useState(0);
  const [form, setForm] = useState({
    name: '',
    email: '',
    type: 'Support',
    rating: 5,
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/contact', form);
      setSuccess(data.message);
      toast.success('Feedback / inquiry submitted!');
      setForm({ name: '', email: '', type: 'Support', rating: 5, subject: '', message: '' });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to send message. Please check fields.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white">
      <section className="bg-navy-900 py-14 px-4 text-white">
        <div className="mx-auto max-w-5xl text-center space-y-3">
          <span className="text-xs font-bold uppercase tracking-widest text-teal-300">
            About CivicLens
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold">
            Making Municipal Services Transparent, Accessible & Accountable
          </h1>
          <p className="mx-auto max-w-2xl text-sm text-slate-300 leading-relaxed">
            CivicLens bridges the communication gap between residents and local government bodies
            with geo-located grievance reporting, rule-based routing, and verifiable proof of repair.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 grid grid-cols-1 gap-6 md:grid-cols-3">
        {[
          {
            icon: Eye,
            title: 'Public Transparency',
            desc: 'Interactive OpenStreetMap views allow every citizen to inspect active civic issues, official remarks, and before-and-after completion evidence.',
          },
          {
            icon: Users,
            title: 'Community Prioritization',
            desc: 'Through deterministic upvoting and duplicate prevention, neighborhoods collectively elevate critical hazards to municipal dispatchers.',
          },
          {
            icon: ShieldCheck,
            title: 'Audited Accountability',
            desc: 'Every transition across the 6-stage lifecycle is permanently logged with timestamps, staff identity, and official remarks.',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="civic-card p-6 space-y-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Icon className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-bold text-navy-900">{card.title}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{card.desc}</p>
            </div>
          );
        })}
      </section>

      <section id="faq" className="bg-slate-50 border-t border-slate-200 py-14 px-4">
        <div className="mx-auto max-w-6xl grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="text-2xl font-extrabold text-navy-900">Frequently Asked Questions</h2>
            <div className="space-y-3">
              {FAQS.map((item, idx) => (
                <div key={idx} className="civic-card overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                    className="flex w-full items-center justify-between p-4 text-left text-sm font-bold text-navy-900"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-500 transition-transform ${
                        openFaq === idx ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {openFaq === idx && (
                    <div className="border-t border-slate-100 px-4 py-3 text-sm text-slate-600 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 civic-card p-6 sm:p-8">
            <h2 className="text-2xl font-extrabold text-navy-900">
              Contact & Platform Feedback
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Share platform feedback, request support, or submit partnership inquiries directly to
              municipal administrators.
            </p>

            {success && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{success}</span>
              </div>
            )}
            {error && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
                    Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="civic-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="civic-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
                    Inquiry Type
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="civic-input"
                  >
                    <option value="Support">Support Request</option>
                    <option value="Feedback">Platform Feedback</option>
                    <option value="Complaint">Service Escalation</option>
                    <option value="Partnership">Civic Partnership</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
                    Experience Rating
                  </label>
                  <div className="flex items-center gap-1.5 pt-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setForm({ ...form, rating: star })}
                        className="p-1"
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star
                          className={`h-5 w-5 ${
                            star <= form.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-xs font-semibold text-slate-500">
                      {form.rating}/5
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
                  Subject
                </label>
                <input
                  type="text"
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="civic-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
                  Message
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={10}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="civic-input"
                />
              </div>
              <button type="submit" disabled={submitting} className="civic-btn-primary w-full py-3">
                <Send className="h-4 w-4" /> {submitting ? 'Sending...' : 'Submit Inquiry'}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
