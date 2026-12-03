import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Mail, Phone, MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-navy-900 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-white">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-600">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <span className="text-lg font-bold">CivicLens</span>
            </div>
            <p className="text-sm leading-relaxed text-slate-400">
              Transparent, rule-driven public grievance reporting and municipal accountability
              platform connecting citizens and city departments.
            </p>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white">
              Citizen Services
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/report" className="hover:text-teal-300 transition">
                  Report a Public Issue
                </Link>
              </li>
              <li>
                <Link to="/map" className="hover:text-teal-300 transition">
                  Live Complaint Map
                </Link>
              </li>
              <li>
                <Link to="/track" className="hover:text-teal-300 transition">
                  Track Complaint ID
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-teal-300 transition">
                  Citizen Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white">
              Governance
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/about" className="hover:text-teal-300 transition">
                  Platform Purpose & Impact
                </Link>
              </li>
              <li>
                <Link to="/auth" className="hover:text-teal-300 transition">
                  Department & Admin Portal
                </Link>
              </li>
              <li>
                <Link to="/about#faq" className="hover:text-teal-300 transition">
                  Frequently Asked Questions
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white">
              Civic Helpdesk
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-teal-400 shrink-0" />
                <span>Municipal Command Center, City Hall</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-teal-400 shrink-0" />
                <span>Toll-Free Helpline: 1800-CIVIC-01</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-teal-400 shrink-0" />
                <span>support@civiclens.gov</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} CivicLens Public Accountability Platform. All rights reserved.</p>
          <p>Deterministic Rule-Based Civic Workflow • OpenStreetMap & Leaflet</p>
        </div>
      </div>
    </footer>
  );
}
