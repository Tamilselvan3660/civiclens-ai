import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, FileText } from 'lucide-react';
import { AppShell } from '../components/common/AppShell';
import { LoadingSpinner, EmptyState } from '../components/common/StatusBadge';
import { notificationApi } from '../api/services';
import { formatDateTime } from '../utils/formatters';
import { useToast } from '../context/ToastContext';

export function NotificationsPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await notificationApi.list();
      if (res?.success) setItems(res.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id) => {
    await notificationApi.markRead(id);
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAll = async () => {
    await notificationApi.markAllRead();
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    toast.success('All notifications marked as read.');
  };

  const unreadCount = items.filter((i) => !i.read).length;

  return (
    <AppShell
      title="Notifications"
      subtitle="Stay updated on complaint submissions, assignments, status changes, and resolutions."
      maxWidth="max-w-3xl"
    >
      <div className="bg-white rounded-3xl border border-slate-100 shadow-soft overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">
            {unreadCount} unread notification{unreadCount === 1 ? '' : 's'}
          </span>
          {unreadCount > 0 && (
            <button
              onClick={markAll}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D56C7] hover:underline"
            >
              <CheckCheck className="w-4 h-4" /> Mark all as read
            </button>
          )}
        </div>

        <div className="p-4">
          {loading ? (
            <LoadingSpinner label="Loading notifications..." />
          ) : items.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="All caught up!"
              description="Notifications appear here whenever your complaints are submitted, assigned, updated, or resolved."
            />
          ) : (
            <div className="space-y-2.5">
              {items.map((n) => (
                <div
                  key={n.id}
                  onClick={() => !n.read && markRead(n.id)}
                  className={`p-4 rounded-2xl border transition cursor-pointer ${
                    n.read
                      ? 'bg-white border-slate-100'
                      : 'bg-blue-50/60 border-blue-200 hover:bg-blue-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {!n.read && <span className="w-2 h-2 rounded-full bg-[#FFA93A] shrink-0" />}
                        <h3 className="text-sm font-bold text-slate-900">{n.title}</h3>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                      <p className="text-[10px] text-slate-400 mt-1.5">{formatDateTime(n.createdAt)}</p>
                    </div>
                    {n.complaintId && (
                      <Link
                        to={`/complaints/${n.complaintId}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-[11px] font-semibold text-[#1D56C7] shrink-0 hover:bg-slate-50"
                      >
                        <FileText className="w-3 h-3" /> View
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

