import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Clock, CheckCircle2, RefreshCw, ClipboardList, Camera } from 'lucide-react';
import { AppShell } from '../components/common/AppShell';
import { StatusBadge, LoadingSpinner, EmptyState } from '../components/common/StatusBadge';
import { officerApi } from '../api/services';
import { resolveMediaUrl } from '../api/client';
import { formatDateTime } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';

export function OfficerDashboardPage() {
  const { user } = useAuth();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await officerApi.getComplaints({
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        q: query.trim() || undefined,
      });
      if (res?.success) setItems(res.data || []);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, query]);

  useEffect(() => {
    load();
  }, [load]);

  const counts = {
    total: items.length,
    assigned: items.filter((c) => c.status === 'ASSIGNED').length,
    started: items.filter((c) => c.status === 'IN_PROGRESS').length,
    resolved: items.filter((c) => c.status === 'RESOLVED').length,
  };

  return (
    <AppShell
      title="Officer Field Dashboard"
      subtitle={`Signed in as ${user?.fullName}${user?.departmentName ? ` • ${user.departmentName}` : ''} — manage assigned complaints and upload proof photos.`}
    >
      {/* KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Visible Queue', value: counts.total, icon: ClipboardList, bg: 'bg-[#3668D6]/10 text-[#1D56C7]' },
          { label: 'Newly Assigned', value: counts.assigned, icon: Clock, bg: 'bg-amber-50 text-amber-600' },
          { label: 'In Started', value: counts.started, icon: RefreshCw, bg: 'bg-sky-50 text-[#1E88E5]' },
          { label: 'Resolved', value: counts.resolved, icon: CheckCircle2, bg: 'bg-emerald-50 text-emerald-600' },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-soft flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 font-medium">{k.label}</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-0.5">{k.value}</p>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${k.bg}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Filters & Search matching Ref #3 amber aesthetic */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-soft p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#FFA93A] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search assigned token, title, or address..."
              className="w-full rounded-xl border border-[#FFA93A]/80 pl-10 pr-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#FFA93A]/20"
            />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto">
            {[
              { k: 'ALL', l: 'All' },
              { k: 'ASSIGNED', l: 'Assigned' },
              { k: 'STARTED', l: 'Started' },
              { k: 'RESOLVED', l: 'Resolved' },
            ].map((t) => (
              <button
                key={t.k}
                onClick={() => setStatusFilter(t.k)}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                  statusFilter === t.k ? 'bg-[#FFA93A] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {t.l}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading assigned complaints..." />
        ) : items.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No assigned complaints"
            description="When an administrator assigns a civic issue to you, it will appear here."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {items.map((c) => {
              const thumb = c.media?.find((m) => m.mediaType === 'ISSUE_PHOTO');
              return (
                <Link
                  key={c.id}
                  to={`/complaints/${c.id}`}
                  className="rounded-2xl border border-slate-100 bg-white shadow-soft hover:shadow-card hover:border-[#FFA93A]/50 transition p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-bold text-[#E5A93C]">#{c.trackingId}</span>
                      <StatusBadge status={c.status} />
                    </div>
                    <div className="flex gap-3">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-slate-900 text-sm truncate">{c.title}</h3>
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2">{c.description}</p>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-2">
                          <MapPin className="w-3.5 h-3.5 shrink-0 text-[#FFA93A]" />
                          <span className="truncate">{c.address}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span>{formatDateTime(c.submittedAt)}</span>
                        </div>
                      </div>
                      <div className="w-20 h-20 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                        {thumb ? (
                          <img src={resolveMediaUrl(thumb.fileUrl)} alt={c.title} className="w-full h-full object-cover" />
                        ) : (
                          <Camera className="w-6 h-6 text-slate-300" />
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      By <strong className="text-slate-700">{c.citizen?.fullName}</strong>
                    </span>
                    <span className="font-bold text-[#1D56C7]">Manage &amp; Upload Proof →</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}

