import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, ClipboardList, Clock, CheckCircle2, RefreshCw, SearchCheck, MapPin, ArrowRight } from 'lucide-react';
import { AppShell } from '../components/common/AppShell';
import { StatusBadge, LoadingSpinner, EmptyState } from '../components/common/StatusBadge';
import { complaintApi } from '../api/services';
import { resolveMediaUrl } from '../api/client';
import { formatDateTime } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';

export function CitizenDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ totalComplaints: 0, pendingComplaints: 0, inProgressComplaints: 0, resolvedComplaints: 0 });
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([complaintApi.getMyStats(), complaintApi.getMyComplaints({})])
      .then(([sRes, cRes]) => {
        if (sRes?.success) setStats(sRes.data);
        if (cRes?.success) setRecent((cRes.data || []).slice(0, 5));
      })
      .finally(() => setLoading(false));
  }, []);

  const kpis = [
    { label: 'Total Complaints', value: stats.totalComplaints, icon: ClipboardList, color: 'from-[#3668D6] to-[#1D56C7]' },
    { label: 'Pending', value: stats.pendingComplaints, icon: Clock, color: 'from-[#FFA93A] to-[#F59820]' },
    { label: 'In Progress', value: stats.inProgressComplaints, icon: RefreshCw, color: 'from-[#1E88E5] to-[#0F6FC6]' },
    { label: 'Resolved', value: stats.resolvedComplaints, icon: CheckCircle2, color: 'from-[#18B872] to-[#14D0B0]' },
  ];

  return (
    <AppShell
      title={`Welcome, ${user?.fullName || 'Citizen'}`}
      subtitle="Monitor your civic issue reports, track live status updates, and help improve your neighborhood."
    >
      {/* Hero Action Banner matching Splash/Auth royal-blue -> teal identity */}
      <div className="splash-gradient rounded-3xl p-6 sm:p-8 text-white shadow-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 mb-6">
        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-white/20 text-xs font-semibold mb-2">
            CivicLens AI Citizen Portal
          </span>
          <h2 className="text-2xl font-bold tracking-tight">Spot a civic issue nearby?</h2>
          <p className="text-white/85 text-sm mt-1 max-w-lg">
            Snap a photo, pin the location on OpenStreetMap, or record a quick voice note — submit in under 30 seconds.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link
            to="/report"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-[#1D56C7] font-bold text-sm shadow-lg hover:bg-slate-50 transition"
          >
            <FilePlus2 className="w-4 h-4" />
            Report Issue
          </Link>
          <Link
            to="/track"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/15 border border-white/30 text-white font-semibold text-sm hover:bg-white/25 transition"
          >
            <SearchCheck className="w-4 h-4" />
            Track Token
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-soft flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-500">{k.label}</p>
                <p className="text-3xl font-extrabold text-slate-900 mt-1">{loading ? '—' : k.value}</p>
              </div>
              <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${k.color} text-white flex items-center justify-center shrink-0 shadow-sm`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Complaints */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-soft overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900">Recent Complaints</h3>
            <p className="text-xs text-slate-500">Latest issues submitted from your account</p>
          </div>
          <Link to="/complaints" className="inline-flex items-center gap-1 text-xs font-bold text-[#1D56C7] hover:underline">
            View All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="p-5">
          {loading ? (
            <LoadingSpinner label="Loading your complaints..." />
          ) : recent.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No complaints submitted yet"
              description="Report your first civic issue and track it end-to-end with a unique token ID."
              action={
                <Link
                  to="/report"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#14D0B0] text-white text-xs font-bold"
                >
                  <FilePlus2 className="w-4 h-4" /> Report a Civic Issue
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {recent.map((c) => {
                const thumb = c.media?.find((m) => m.mediaType === 'ISSUE_PHOTO');
                return (
                  <Link
                    key={c.id}
                    to={`/complaints/${c.id}`}
                    className="flex items-center gap-4 py-3.5 hover:bg-slate-50/80 rounded-xl px-2 transition"
                  >
                    <div className="w-14 h-14 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                      {thumb ? (
                        <img src={resolveMediaUrl(thumb.fileUrl)} alt={c.title} className="w-full h-full object-cover" />
                      ) : (
                        <ClipboardList className="w-6 h-6 text-slate-300" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-[#E5A93C]">#{c.trackingId}</span>
                        <StatusBadge status={c.status} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 truncate mt-0.5">{c.title}</h4>
                      <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-0.5">
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="w-3 h-3 shrink-0" /> {c.address}
                        </span>
                        <span className="hidden sm:inline shrink-0">{formatDateTime(c.submittedAt)}</span>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-300 shrink-0" />
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

