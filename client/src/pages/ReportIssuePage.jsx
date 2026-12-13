import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LocateFixed,
  Search,
  Upload,
  X,
  AlertTriangle,
  CheckCircle2,
  Building2,
  ThumbsUp,
  Send,
} from 'lucide-react';
import ComplaintMap from '../components/ComplaintMap';
import { CATEGORIES, CATEGORY_DEPARTMENT_HINTS, DEFAULT_MAP_CENTER } from '../constants/civicData';
import api from '../services/api';

export default function ReportIssuePage() {
  const [form, setForm] = useState({
    title: '',
    category: CATEGORIES[0],
    description: '',
    address: '',
    ward: '',
    lat: DEFAULT_MAP_CENTER[0],
    lng: DEFAULT_MAP_CENTER[1],
  });
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [gpsStatus, setGpsStatus] = useState('');
  const [duplicates, setDuplicates] = useState([]);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdComplaint, setCreatedComplaint] = useState(null);
  const [locationSearch, setLocationSearch] = useState('');
const [searchingLocation, setSearchingLocation] = useState(false);
const [locationResults, setLocationResults] = useState([]);

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []);
    const combined = [...files, ...selected].slice(0, 5);
    setFiles(combined);
    setPreviews(combined.map((f) => ({ name: f.name, url: URL.createObjectURL(f) })));
  };

  const removeFile = (index) => {
    const nextFiles = files.filter((_, i) => i !== index);
    setFiles(nextFiles);
    setPreviews(nextFiles.map((f) => ({ name: f.name, url: URL.createObjectURL(f) })));
  };

  const detectGPS = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation is not supported by your browser. Please click the map.');
      return;
    }
    setGpsStatus('Requesting location permission...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setForm((prev) => ({
          ...prev,
          lat,
          lng,
          address: prev.address || `GPS Coordinates (${lat}, ${lng})`,
        }));
        setGpsStatus(`Location detected (${lat}, ${lng}). You can refine by clicking the map.`);
      },
      () => {
        setGpsStatus('Location permission denied or unavailable. Click on the map to pin location.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };
    // Search for a location using OpenStreetMap
  const searchLocation = async (e) => {
    e.preventDefault();

    if (!locationSearch.trim()) {
      setGpsStatus('Please enter a place name to search.');
      return;
    }

    setSearchingLocation(true);
    setLocationResults([]);
    setGpsStatus('');

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(locationSearch)}`
      );

      if (!response.ok) {
        throw new Error('Location search failed.');
      }

      const results = await response.json();

      if (results.length === 0) {
        setGpsStatus('No locations found. Try a different search.');
      } else {
        setLocationResults(results);
      }
    } catch (err) {
      setGpsStatus('Unable to search locations. Please try again.');
    } finally {
      setSearchingLocation(false);
    }
  };

  // Select a location from search results
  const selectSearchLocation = (place) => {
    const lat = Number(Number(place.lat).toFixed(6));
    const lng = Number(Number(place.lon).toFixed(6));

    setForm((prev) => ({
      ...prev,
      lat,
      lng,
      address: place.display_name,
    }));

    setLocationSearch(place.display_name);
    setLocationResults([]);
    setGpsStatus('Location selected successfully!');
  };

  const submitFinalComplaint = async () => {
    setError('');
    setSubmitting(true);
    setShowDuplicateModal(false);
    try {
      const formData = new FormData();
      formData.append('title', form.title);
      formData.append('category', form.category);
      formData.append('description', form.description);
      formData.append('address', form.address);
      formData.append('ward', form.ward);
      formData.append('lat', String(form.lat));
      formData.append('lng', String(form.lng));
      files.forEach((f) => formData.append('images', f));

      const { data } = await api.post('/complaints', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setCreatedComplaint(data.complaint);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit complaint. Please review your inputs.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckAndSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.title.trim().length < 5) {
      return setError('Complaint title must be at least 5 characters.');
    }
    if (form.description.trim().length < 15) {
      return setError('Please provide a detailed description (at least 15 characters).');
    }

    setSubmitting(true);
    try {
      const { data } = await api.get('/complaints/check-duplicates', {
        params: { category: form.category, lat: form.lat, lng: form.lng },
      });
      if (data.duplicates && data.duplicates.length > 0) {
        setDuplicates(data.duplicates);
        setShowDuplicateModal(true);
        setSubmitting(false);
        return;
      }
      await submitFinalComplaint();
    } catch {
      await submitFinalComplaint();
    }
  };

  const upvoteExisting = async (id) => {
    try {
      const { data } = await api.post(`/complaints/${id}/upvote`);
      setDuplicates((prev) =>
        prev.map((d) => (d._id === id ? { ...d, upvoteCount: data.upvoteCount, upvotedNow: true } : d))
      );
    } catch {
      // ignore
    }
  };

  if (createdComplaint) {
    return (
      <div className="min-h-[70vh] bg-slate-50 py-12 px-4">
        <div className="mx-auto max-w-xl civic-card p-8 text-center space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="text-2xl font-extrabold text-navy-900">Complaint Submitted Successfully!</h1>
          <p className="text-sm text-slate-600">
            Your civic report has been registered and automatically prioritized as{' '}
            <strong className="text-navy-900">{createdComplaint.priority}</strong> priority.
          </p>
          <div className="rounded-xl bg-navy-50 border border-navy-200 p-4">
            <span className="text-xs uppercase font-bold text-slate-500">Unique Complaint ID</span>
            <p className="mt-1 font-mono text-2xl font-extrabold text-navy-900">
              {createdComplaint.complaintId}
            </p>
            {createdComplaint.suggestedDepartment && (
              <p className="mt-2 text-xs text-teal-800">
                Auto-Suggested Department: <strong>{createdComplaint.suggestedDepartment.name}</strong>
              </p>
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link to={`/track/${createdComplaint.complaintId}`} className="civic-btn-teal">
              Track Complaint Progress
            </Link>
            <Link to="/dashboard" className="civic-btn-outline">
              Go to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 py-10 px-4">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <span className="text-xs font-bold uppercase tracking-widest text-teal-700">
            Citizen Grievance Filing
          </span>
          <h1 className="mt-1 text-3xl font-extrabold text-navy-900">Report a Public Issue</h1>
          <p className="mt-1 text-sm text-slate-600">
            Provide clear details, upload photos, and select the exact location on the map.
          </p>
        </div>

        {error && (
          <div className="mb-6 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleCheckAndSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Form */}
          <div className="lg:col-span-7 civic-card p-6 space-y-5">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">
                Complaint Title *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Deep pothole near Central Market Bus Stop"
                className="civic-input"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">
                Issue Category *
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="civic-input"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <div className="mt-2 flex items-center gap-2 rounded-lg bg-teal-50 border border-teal-200 px-3 py-2 text-xs text-teal-900">
                <Building2 className="h-4 w-4 text-teal-700 shrink-0" />
                <span>
                  Rule-Based Suggested Department:{' '}
                  <strong>{CATEGORY_DEPARTMENT_HINTS[form.category]}</strong>
                </span>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">
                Detailed Description *
              </label>
              <textarea
                rows={4}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe the severity, landmarks, safety hazards, and how long the issue has existed..."
                className="civic-input"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">
                  Street Address / Landmark *
                </label>
                <input
                  type="text"
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="12th Main, Near City Hospital"
                  className="civic-input"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">
                  Ward / Zone (Optional)
                </label>
                <input
                  type="text"
                  value={form.ward}
                  onChange={(e) => setForm({ ...form, ward: e.target.value })}
                  placeholder="e.g. Ward 12"
                  className="civic-input"
                />
              </div>
            </div>

            {/* Multiple Image Upload */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">
                Upload Photographs (Max 5, JPG/PNG/WEBP up to 5MB each)
              </label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 hover:border-teal-500 hover:bg-teal-50/30 transition">
                <Upload className="h-7 w-7 text-teal-600 mb-2" />
                <span className="text-sm font-semibold text-navy-900">
                  Click to select problem photographs
                </span>
                <span className="text-xs text-slate-500 mt-1">
                  Multiple images supported ({files.length}/5 selected)
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {previews.length > 0 && (
                <div className="mt-3 grid grid-cols-3 sm:grid-cols-5 gap-3">
                  {previews.map((p, idx) => (
                    <div key={idx} className="relative rounded-lg overflow-hidden border border-slate-200 aspect-square">
                      <img src={p.url} alt={p.name} className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        className="absolute right-1 top-1 rounded-full bg-navy-900/80 p-1 text-white hover:bg-red-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button type="submit" disabled={submitting} className="civic-btn-teal w-full py-3.5 text-base">
              <Send className="h-4 w-4" />
              {submitting ? 'Checking Nearby Duplicates & Submitting...' : 'Submit Civic Complaint'}
            </button>
          </div>

          {/* Right Map Location Picker */}
          <div className="lg:col-span-5 space-y-4">
            <div className="civic-card p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-navy-900">Pin Location on Map *</h2>
                  <p className="text-xs text-slate-500">Click anywhere or drag pin to exact spot</p>
                </div>
                <button type="button" onClick={detectGPS} className="civic-btn-primary py-2 px-3 text-xs">
                  <LocateFixed className="h-4 w-4" /> Detect GPS
                </button>
              </div>

              {gpsStatus && (
                <div className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-700">
                  {gpsStatus}
                </div>
              )}

             {/* Search for another location */}
<form onSubmit={searchLocation} className="space-y-2">
  <label className="block text-xs font-bold uppercase text-slate-700">
    Search Any Location
  </label>

  <div className="flex gap-2">
    <input
      type="text"
      value={locationSearch}
      onChange={(e) => setLocationSearch(e.target.value)}
      placeholder="e.g. Belagavi Railway Station"
      className="civic-input flex-1 min-w-0"
    />

    <button
      type="submit"
      disabled={searchingLocation}
      className="civic-btn-primary px-3"
    >
      <Search className="h-4 w-4" />
      {searchingLocation ? 'Searching...' : 'Search'}
    </button>
  </div>

  {locationResults.length > 0 && (
    <div className="rounded-lg border border-slate-200 bg-white divide-y divide-slate-100">
      {locationResults.map((place) => (
        <button
          key={place.place_id}
          type="button"
          onClick={() => selectSearchLocation(place)}
          className="block w-full px-3 py-3 text-left text-xs text-slate-700 hover:bg-teal-50"
        >
          {place.display_name}
        </button>
      ))}
    </div>
  )}
</form>

{/* Interactive map */}
<ComplaintMap
  selectionMode
  selectedPosition={{ lat: form.lat, lng: form.lng }}
  onLocationSelect={(lat, lng) =>
    setForm((prev) => ({ ...prev, lat, lng }))
  }
  height="360px"
/>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                  <span className="text-slate-500 block">Latitude</span>
                  <span className="font-mono font-bold text-navy-900">{form.lat}</span>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                  <span className="text-slate-500 block">Longitude</span>
                  <span className="font-mono font-bold text-navy-900">{form.lng}</span>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>

      {/* Duplicate Detection Modal */}
      {showDuplicateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-amber-100 p-2.5 text-amber-700">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-navy-900">
                  Similar Nearby Issue Found!
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  We detected {duplicates.length} open report(s) in the same category within 500m.
                  Supporting an existing complaint boosts its priority faster.
                </p>
              </div>
            </div>

            <div className="max-h-60 overflow-y-auto space-y-2.5">
              {duplicates.map((dup) => (
                <div
                  key={dup._id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-navy-800">
                      {dup.complaintId}
                    </span>
                    <span className="text-xs text-teal-700 font-semibold">
                      {(dup.distanceKm * 1000).toFixed(0)}m away • {dup.status}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">{dup.title}</p>
                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => upvoteExisting(dup._id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      {dup.upvotedNow ? 'Upvoted!' : 'Support Existing'} ({dup.upvoteCount})
                    </button>
                    <Link
                      to={`/track/${dup.complaintId}`}
                      className="text-xs font-semibold text-navy-800 hover:underline"
                    >
                      View Details →
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowDuplicateModal(false)}
                className="civic-btn-outline"
              >
                Cancel Submission
              </button>
              <button type="button" onClick={submitFinalComplaint} className="civic-btn-primary">
                Proceed & Submit New Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
