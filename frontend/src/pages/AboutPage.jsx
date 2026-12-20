import React from 'react';
import { Link } from 'react-router-dom';
import { Camera, MapPin, ShieldCheck, Bell, ArrowLeft } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';

export function AboutPage() {
  return (
    <div className="min-h-screen bg-[#f5f7fb]">
      <header className="bg-white border-b border-slate-200 px-4 sm:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <BrandLogo variant="square" size={36} />
          <div className="leading-tight">
            <div className="font-bold text-slate-900 text-sm">CivicLens AI</div>
            <div className="text-[11px] text-slate-500">See it. Snap it. Fix it.</div>
          </div>
        </Link>
        <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D56C7] hover:underline">
          <ArrowLeft className="w-4 h-4" /> Back
        </Link>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-10 space-y-6">
        <div className="splash-gradient rounded-3xl p-8 text-white shadow-card">
          <h1 className="text-3xl font-extrabold">About CivicLens AI</h1>
          <p className="text-white/90 text-sm mt-2 leading-relaxed">
            CivicLens AI is a full-stack Civic Issue Reporting and Complaint Management platform connecting citizens, field officers, and municipal administrators in real time.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { icon: Camera, title: 'Photo & Voice Evidence', text: 'Upload issue photos, capture work-started and work-completed proofs, and attach optional voice notes.' },
            { icon: MapPin, title: 'OpenStreetMap & GPS', text: 'Pin exact issue coordinates interactively or auto-detect location from your browser GPS.' },
            { icon: ShieldCheck, title: 'Role-Based Security', text: 'BCrypt hashing, JWT revocation on logout, dual email/phone OTP verification, and strict RBAC.' },
            { icon: Bell, title: 'Live Tracking & Alerts', text: 'Track any complaint token ID publicly and receive instant in-app status notifications.' },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-soft">
                <Icon className="w-6 h-6 text-[#3668D6] mb-2" />
                <h2 className="font-bold text-slate-900 text-sm">{f.title}</h2>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{f.text}</p>
              </div>
            );
          })}
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-soft text-xs text-slate-600 space-y-2">
          <h3 className="font-bold text-slate-900 text-sm">Terms &amp; Privacy Notice</h3>
          <p>
            By registering on CivicLens AI, you agree to submit truthful civic issue reports and refrain from uploading unlawful or unrelated media. Passwords and 6-digit OTPs are hashed securely with BCrypt and never stored in plain text.
          </p>
        </div>
      </main>
    </div>
  );
}

