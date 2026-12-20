import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Search, MapPin, Clock, User, ClipboardList, Plus } from 'lucide-react';
import { AppShell } from '../components/common/AppShell';
import { StatusBadge, LoadingSpinner, EmptyState } from '../components/common/StatusBadge';
import { complaintApi, officerApi, adminApi } from '../api/services';
import { resolveMediaUrl } from '../api/client';
import { formatDateTime } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';

const TABS = [
  { key: 'ALL', label: 'All Complaints' },
  { key: 'ASSIGNED', label: 'Assigned' },
  { key: 'STARTED', label: 'Started' },
  { key: 'RESOLVED', label: 'Resolved' },
];

/**
 * Complaints List screen matching Reference #3 (Left "Started" & Right "Resolved" panels)
 */
export function ComplaintsListPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'ALL';
  const [search, setSearch] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError('');
    const params = {
      status: activeTab === 'ALL' ? undefined : activeTab,
      q: search.trim() || undefined,
    };

    const call =
      user?.role === 'ADMIN'
        ? adminApi.getComplaints(params)
        : user?.role === 'OFFICER'
        ? officerApi.getComplaints(params)
        : complaintApi.getMyComplaints(params);

    call
      .then((res) => {
        if (mounted && res?.success) setItems(res.data || []);
      })
      .catch(() => {
        if (mounted) setError('Could not load complaints right now.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [activeTab, search, user?.role]);

  return (
    <AppShell maxWidth="max-w-3xl">
      <div className="bg-white rounded-[28px] shadow-card border border-slate-100 overflow-hidden">
        {/* Clean White Header matching Reference #3 */}
        <div className="px-5 h-16 flex items-center justify-between border-b border-slate-100">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-2 -ml-2 rounded-full text-slate-800 hover:bg-slate-100 transition"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold text-slate-900">Complaint</h1>
          {user?.role === 'CITIZEN' ? (
            <Link
              to="/report"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#14D0B0] text-white text-xs font-bold hover:bg-[#10B69A] transition"
            >
              <Plus className="w-3.5 h-3.5" /> New
            </Link>
          ) : (
            <div className="w-9" />
          )}
        </div>

        <div className="p-5 space-y-4">
          {/* Amber-bordered Pill Search Bar matching Reference #3 */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#FFA93A] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder='Search for "Road Services", tracking ID, or address'
              className="w-full rounded-xl border border-[#FFA93A]/80 bg-white pl-11 pr-4 py-2.5 text-sm text-slate-800 placeholder:text-[#FFA93A]/70 outline-none focus:ring-2 focus:ring-[#FFA93A]/20"
            />
          </div>

          {/* Horizontal Filter Pills matching Reference #3 */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {TABS.map((t) => {
              const active = activeTab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setSearchParams(t.key === 'ALL' ? {} : { tab: t.key })}
                  className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                    active
                      ? 'bg-[#FFA93A] text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Cards List */}
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          {loading ? (
            <LoadingSpinner label="Loading complaints..." />
          ) : items.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No complaints found"
              description={
                activeTab === 'ALL'
                  ? 'No complaints match your search yet.'
                  : `There are currently no complaints in the ${activeTab.toLowerCase()} stage.`
              }
              action={
                user?.role === 'CITIZEN' && (
                  <Link
                    to="/report"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1D56C7] text-white text-xs font-bold hover:bg-[#1746A5] transition"
                  >
                    <Plus className="w-4 h-4" /> Report a Civic Issue
                  </Link>
                )
              }
            />
          ) : (
            <div className="space-y-3.5">
              {items.map((c) => {
                const thumb = c.media?.find((m) => m.mediaType === 'ISSUE_PHOTO') || c.media?.find((m) => m.contentType?.startsWith('image/'));
                return (
                  <Link
                    key={c.id}
                    to={`/complaints/${c.id}`}
                    className="block rounded-2xl border border-slate-100 bg-white shadow-soft hover:shadow-card hover:border-[#FFA93A]/40 transition overflow-hidden"
                  >
                    <div className="p-4">
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className="text-xs font-semibold text-slate-500">#{c.trackingId}</span>
                        <StatusBadge status={c.status} />
                      </div>

                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                            {c.title}
                          </h3>
                          <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1.5">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{c.address}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{formatDateTime(c.submittedAt)}</span>
                          </div>
                        </div>

                        <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200 flex items-center justify-center">
                          {thumb ? (
                            <img
                              src={resolveMediaUrl(thumb.fileUrl)}
                              alt={c.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ClipboardList className="w-7 h-7 text-slate-300" />
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="px-4 py-2.5 bg-slate-50/70 border-t border-slate-100 flex items-center gap-1.5 text-xs text-slate-600">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        Complaint registered By{' '}
                        <strong className="text-[#E5A93C] font-semibold">
                          {c.citizen?.fullName || 'Citizen'}
                        </strong>
                      </span>
                    </div>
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

