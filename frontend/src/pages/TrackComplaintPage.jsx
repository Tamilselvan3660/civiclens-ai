import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, ChevronsRight, Construction, Trash2, Droplets, Lightbulb, Sparkles, Building2, AlertCircle } from 'lucide-react';
import { StarRating, LoadingSpinner, EmptyState, StatusBadge } from '../components/common/StatusBadge';
import { complaintApi } from '../api/services';
import { formatDateTime } from '../utils/formatters';
import { useToast } from '../context/ToastContext';

function CategoryIcon({ code }) {
  const map = {
    ROAD_DAMAGE: { Icon: Construction, color: 'text-amber-600 bg-amber-50' },
    GARBAGE_WASTE: { Icon: Trash2, color: 'text-sky-600 bg-sky-50' },
    WATER_SUPPLY: { Icon: Droplets, color: 'text-blue-600 bg-blue-50' },
    DRAINAGE: { Icon: Droplets, color: 'text-teal-600 bg-teal-50' },
    STREETLIGHTS: { Icon: Lightbulb, color: 'text-yellow-600 bg-yellow-50' },
    PUBLIC_SANITATION: { Icon: Sparkles, color: 'text-emerald-600 bg-emerald-50' },
    INFRASTRUCTURE: { Icon: Building2, color: 'text-indigo-600 bg-indigo-50' },
  };
  const { Icon, color } = map[code] || { Icon: AlertCircle, color: 'text-slate-600 bg-slate-100' };
  return (
    <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
      <Icon className="w-6 h-6" />
    </div>
  );
}

/**
 * Complaint Status / Token Tracker matching Reference #6:
 * Royal blue #0F6FC6 header bar + rounded pill Search Token Number bar +
 * Stacked white cards with category icon, bold token ID, timestamp, pill status badge,
 * description, 5-star rating control, and "Similar Complaint >>" link.
 */
export function TrackComplaintPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [similarLabel, setSimilarLabel] = useState('');

  const loadList = async (q = '') => {
    setLoading(true);
    setSimilarLabel('');
    try {
      const res = await complaintApi.trackList(q.trim());
      if (res?.success) setItems(res.data || []);
    } catch {
      toast.error('Could not fetch complaints.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadList('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    loadList(query);
  };

  const handleSimilar = async (trackingId) => {
    setLoading(true);
    try {
      const res = await complaintApi.similar(trackingId);
      if (res?.success) {
        setItems(res.data || []);
        setSimilarLabel(`Showing similar complaints to ${trackingId}`);
      }
    } catch {
      toast.error('Could not load similar complaints');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f2f4f7] flex justify-center">
      <div className="w-full max-w-[540px] bg-[#f2f4f7] min-h-screen flex flex-col shadow-xl">
        {/* Royal Blue #0F6FC6 Header matching Reference #6 */}
        <header className="bg-[#0F6FC6] text-white sticky top-0 z-20 shadow-md">
          <div className="px-4 h-14 flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="p-2 -ml-2 rounded-full hover:bg-white/15 transition"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-base font-bold tracking-wide">Complaint Status</h1>
            <Link to="/dashboard" className="text-xs font-semibold text-white/90 hover:text-white">
              Home
            </Link>
          </div>

          {/* Search Token Number pill input */}
          <form onSubmit={handleSearch} className="px-4 pb-4">
            <div className="relative">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Token Number (e.g. RD-2026-100456)"
                className="w-full rounded-full bg-white text-slate-800 placeholder:text-slate-400 pl-5 pr-12 py-2.5 text-sm shadow-inner outline-none"
              />
              <button
                type="submit"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-[#0F6FC6]"
                aria-label="Search token"
              >
                <Search className="w-5 h-5" />
              </button>
            </div>
          </form>
        </header>

        <main className="flex-1 p-4 space-y-3.5">
          {similarLabel && (
            <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-blue-50 border border-blue-200 text-xs text-[#0F6FC6]">
              <span>{similarLabel}</span>
              <button onClick={() => loadList(query)} className="font-bold hover:underline">
                Clear
              </button>
            </div>
          )}

          {loading ? (
            <LoadingSpinner label="Searching tracking records..." />
          ) : items.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching complaints"
              description="Try another tracking token ID or keyword."
              action={
                <button
                  onClick={() => {
                    setQuery('');
                    loadList('');
                  }}
                  className="px-5 py-2 rounded-full bg-[#0F6FC6] text-white text-xs font-bold"
                >
                  Show All Recent
                </button>
              }
            />
          ) : (
            items.map((c) => (
              <div
                key={c.id}
                className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden"
              >
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <CategoryIcon code={c.category?.code} />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 tracking-tight truncate">
                          {c.trackingId}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {formatDateTime(c.submittedAt)}
                        </div>
                      </div>
                    </div>
                    <StatusBadge status={c.status} />
                  </div>

                  <Link
                    to={`/complaints/${c.id}`}
                    className="block mt-3 text-sm font-medium text-slate-700 hover:text-[#0F6FC6] transition"
                  >
                    {c.title}
                  </Link>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">{c.address}</p>
                </div>

                <div className="px-4 py-2.5 border-t border-slate-100 flex items-center justify-between gap-3 bg-slate-50/40">
                  <StarRating value={c.citizenRating || 0} readOnly size={18} />
                  <button
                    type="button"
                    onClick={() => handleSimilar(c.trackingId)}
                    className="inline-flex items-center gap-0.5 text-xs font-semibold text-slate-700 hover:text-[#0F6FC6] transition"
                  >
                    Similar Complaint
                    <ChevronsRight className="w-3.5 h-3.5 text-[#0F6FC6]" />
                  </button>
                </div>
              </div>
            ))
          )}
        </main>
      </div>
    </div>
  );
}

