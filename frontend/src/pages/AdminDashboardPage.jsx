import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  CheckCircle2,
  Clock,
  RefreshCw,
  Users,
  ShieldCheck,
  Search,
  UserPlus,
  UserCheck,
  UserX,
  Plus,
  X,
} from 'lucide-react';
import { AppShell } from '../components/common/AppShell';
import { StatusBadge, LoadingSpinner } from '../components/common/StatusBadge';
import { adminApi, metaApi } from '../api/services';
import { getApiError } from '../api/client';
import { formatDate } from '../utils/formatters';
import { useToast } from '../context/ToastContext';

export function AdminDashboardPage() {
  const toast = useToast();
  const [tab, setTab] = useState('complaints'); // complaints | officers | citizens
  const [stats, setStats] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [citizens, setCitizens] = useState([]);
  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Complaint filters
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Assign modal
  const [assignTarget, setAssignTarget] = useState(null);
  const [selectedOfficerId, setSelectedOfficerId] = useState('');
  const [assignNotes, setAssignNotes] = useState('');

  // Create officer modal
  const [showCreateOfficer, setShowCreateOfficer] = useState(false);
  const [newOfficer, setNewOfficer] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    departmentId: '',
    address: '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, cRes, oRes, uRes, catRes, deptRes] = await Promise.all([
        adminApi.getStats(),
        adminApi.getComplaints({
          status: statusFilter || undefined,
          categoryId: categoryFilter || undefined,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
          q: q.trim() || undefined,
        }),
        adminApi.getOfficers(),
        adminApi.getCitizens(),
        metaApi.categories(),
        metaApi.departments(),
      ]);
      if (sRes?.success) setStats(sRes.data);
      if (cRes?.success) setComplaints(cRes.data || []);
      if (oRes?.success) setOfficers(oRes.data || []);
      if (uRes?.success) setCitizens(uRes.data || []);
      if (catRes?.success) setCategories(catRes.data || []);
      if (deptRes?.success) setDepartments(deptRes.data || []);
    } catch (err) {
      toast.error(getApiError(err, 'Failed to load admin data'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, categoryFilter, fromDate, toDate, q, toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignTarget || !selectedOfficerId) return;
    try {
      await adminApi.assignOfficer(assignTarget.id, {
        officerId: Number(selectedOfficerId),
        notes: assignNotes.trim() || undefined,
      });
      toast.success(`Assigned ${assignTarget.trackingId} to officer.`);
      setAssignTarget(null);
      setSelectedOfficerId('');
      setAssignNotes('');
      loadAll();
    } catch (err) {
      toast.error(getApiError(err, 'Assignment failed'));
    }
  };

  const handleCreateOfficer = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createOfficer({
        ...newOfficer,
        departmentId: newOfficer.departmentId ? Number(newOfficer.departmentId) : null,
      });
      toast.success('Officer account created and activated.');
      setShowCreateOfficer(false);
      setNewOfficer({ fullName: '', email: '', phone: '', password: '', departmentId: '', address: '' });
      loadAll();
    } catch (err) {
      toast.error(getApiError(err, 'Could not create officer'));
    }
  };

  const handleToggleActive = async (u) => {
    try {
      await adminApi.toggleUserStatus(u.id, !u.active);
      toast.success(`${u.fullName} ${!u.active ? 'activated' : 'deactivated'}.`);
      loadAll();
    } catch (err) {
      toast.error(getApiError(err, 'Could not update account status'));
    }
  };

  const maxCatCount = Math.max(1, ...(stats?.byCategory?.map((x) => x.count) || [1]));

  return (
    <AppShell
      title="Admin Command Center"
      subtitle="Live database statistics, complaint triage, officer assignment, and user management."
      maxWidth="max-w-7xl"
    >
      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5 mb-6">
        {[
          { label: 'Total', value: stats?.totalComplaints ?? 0, icon: ClipboardList, color: 'text-[#1D56C7] bg-blue-50' },
          { label: 'Open', value: (stats?.openComplaints ?? 0) + (stats?.submittedComplaints ?? 0), icon: Clock, color: 'text-emerald-700 bg-emerald-50' },
          { label: 'Assigned', value: stats?.assignedComplaints ?? 0, icon: ShieldCheck, color: 'text-amber-700 bg-amber-50' },
          { label: 'In Progress', value: stats?.inProgressComplaints ?? 0, icon: RefreshCw, color: 'text-sky-700 bg-sky-50' },
          { label: 'Resolved', value: stats?.resolvedComplaints ?? 0, icon: CheckCircle2, color: 'text-green-700 bg-green-50' },
          { label: 'Citizens / Officers', value: `${stats?.totalCitizens ?? 0} / ${stats?.activeOfficers ?? 0}`, icon: Users, color: 'text-indigo-700 bg-indigo-50' },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-soft">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${k.color}`}>
                <Icon className="w-4 h-4" />
              </div>
              <p className="text-xl font-extrabold text-slate-900">{k.value}</p>
              <p className="text-[11px] font-medium text-slate-500">{k.label}</p>
            </div>
          );
        })}
      </div>

      {/* Category Distribution Bar Chart */}
      {stats?.byCategory?.length > 0 && (
        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-soft mb-6">
          <h2 className="text-sm font-bold text-slate-900 mb-3">Complaints by Category (Live DB)</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2.5">
            {stats.byCategory.map((item) => (
              <div key={item.categoryName} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-700 truncate">{item.categoryName}</span>
                  <span className="font-bold text-slate-900">{item.count}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#3668D6] to-[#14D0B0]"
                    style={{ width: `${Math.max(4, (item.count / maxCatCount) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="inline-flex p-1 rounded-full bg-white border border-slate-200 shadow-sm">
          {[
            { k: 'complaints', l: `Complaints (${complaints.length})` },
            { k: 'officers', l: `Officers (${officers.length})` },
            { k: 'citizens', l: `Citizens (${citizens.length})` },
          ].map((t) => (
            <button
              key={t.k}
              onClick={() => setTab(t.k)}
              className={`px-4 py-2 rounded-full text-xs font-bold transition ${
                tab === t.k ? 'bg-[#3668D6] text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.l}
            </button>
          ))}
        </div>

        <button
          onClick={() => setShowCreateOfficer(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#14D0B0] hover:bg-[#10B69A] text-white text-xs font-bold shadow-sm transition"
        >
          <Plus className="w-4 h-4" /> Add Officer
        </button>
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-soft overflow-hidden">
        {tab === 'complaints' && (
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <div className="relative lg:col-span-2">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search token, title, address..."
                  className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm outline-none focus:border-[#3668D6]"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#3668D6]"
              >
                <option value="">All Statuses</option>
                <option value="OPEN">Open</option>
                <option value="ASSIGNED">Assigned</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
                <option value="REJECTED">Rejected</option>
              </select>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#3668D6]"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
              <div className="flex gap-1.5">
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-1/2 rounded-xl border border-slate-200 px-2 py-2 text-xs outline-none"
                  title="From date"
                />
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-1/2 rounded-xl border border-slate-200 px-2 py-2 text-xs outline-none"
                  title="To date"
                />
              </div>
            </div>

            {loading ? (
              <LoadingSpinner label="Loading complaints..." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-3">Token</th>
                      <th className="py-3 px-3">Title &amp; Category</th>
                      <th className="py-3 px-3">Citizen</th>
                      <th className="py-3 px-3">Officer</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3">Date</th>
                      <th className="py-3 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {complaints.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3 font-bold text-[#1D56C7] whitespace-nowrap">
                          <Link to={`/complaints/${c.id}`} className="hover:underline">
                            {c.trackingId}
                          </Link>
                        </td>
                        <td className="py-3 px-3 max-w-[240px]">
                          <div className="font-semibold text-slate-900 truncate">{c.title}</div>
                          <div className="text-[11px] text-slate-500 truncate">{c.category?.name}</div>
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-700 whitespace-nowrap">{c.citizen?.fullName}</td>
                        <td className="py-3 px-3 text-xs whitespace-nowrap">
                          {c.assignedOfficer ? (
                            <span className="font-medium text-slate-800">{c.assignedOfficer.fullName}</span>
                          ) : (
                            <span className="text-amber-600 font-semibold">Unassigned</span>
                          )}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <StatusBadge status={c.status} />
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-500 whitespace-nowrap">{formatDate(c.submittedAt)}</td>
                        <td className="py-3 px-3 text-right whitespace-nowrap space-x-2">
                          <button
                            onClick={() => {
                              setAssignTarget(c);
                              setSelectedOfficerId(c.assignedOfficer?.id || '');
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 hover:bg-[#FFA93A] hover:text-white text-xs font-semibold transition"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            {c.assignedOfficer ? 'Reassign' : 'Assign'}
                          </button>
                          <Link
                            to={`/complaints/${c.id}`}
                            className="text-xs font-bold text-[#1D56C7] hover:underline"
                          >
                            Open
                          </Link>
                        </td>
                      </tr>
                    ))}
                    {complaints.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-sm text-slate-400">
                          No complaints match the current filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {(tab === 'officers' || tab === 'citizens') && (
          <div className="p-5 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide border-b border-slate-100">
                <tr>
                  <th className="py-3 px-3">Name</th>
                  <th className="py-3 px-3">Email</th>
                  <th className="py-3 px-3">Phone</th>
                  {tab === 'officers' && <th className="py-3 px-3">Department</th>}
                  <th className="py-3 px-3">Verified</th>
                  <th className="py-3 px-3">Account</th>
                  <th className="py-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(tab === 'officers' ? officers : citizens).map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3 font-semibold text-slate-900">{u.fullName}</td>
                    <td className="py-3 px-3 text-xs text-slate-600">{u.email}</td>
                    <td className="py-3 px-3 text-xs text-slate-600">{u.phone}</td>
                    {tab === 'officers' && <td className="py-3 px-3 text-xs text-slate-600">{u.departmentName || 'General'}</td>}
                    <td className="py-3 px-3 text-xs">
                      {u.emailVerified && u.phoneVerified ? (
                        <span className="text-emerald-600 font-semibold">Email &amp; Phone</span>
                      ) : (
                        <span className="text-amber-600 font-semibold">Pending</span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          u.active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {u.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => handleToggleActive(u)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                          u.active
                            ? 'bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white'
                            : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white'
                        }`}
                      >
                        {u.active ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                        {u.active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Assign Officer Modal */}
      {assignTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleAssignSubmit} className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-white rounded-2xl shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900">Assign Officer</h3>
                <p className="text-xs text-slate-500">{assignTarget.trackingId} — {assignTarget.title}</p>
              </div>
              <button type="button" onClick={() => setAssignTarget(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Field Officer *</label>
                <select
                  required
                  value={selectedOfficerId}
                  onChange={(e) => setSelectedOfficerId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#3668D6]"
                >
                  <option value="">Choose an active officer...</option>
                  {officers
                    .filter((o) => o.active)
                    .map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.fullName} {o.departmentName ? `(${o.departmentName})` : ''}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Assignment Notes</label>
                <textarea
                  rows={2}
                  value={assignNotes}
                  onChange={(e) => setAssignNotes(e.target.value)}
                  placeholder="Optional instructions for the officer..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setAssignTarget(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-[#3668D6] text-white text-xs font-bold hover:bg-[#1D56C7]">
                  Save Assignment
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Create Officer Modal */}
      {showCreateOfficer && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleCreateOfficer} className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-white rounded-2xl shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Create Field Officer Account</h3>
              <button type="button" onClick={() => setShowCreateOfficer(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <input required placeholder="Full Name" value={newOfficer.fullName} onChange={(e) => setNewOfficer((p) => ({ ...p, fullName: e.target.value }))} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
              <input required type="email" placeholder="Email Address" value={newOfficer.email} onChange={(e) => setNewOfficer((p) => ({ ...p, email: e.target.value }))} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
              <input required placeholder="Phone (+919876543210)" value={newOfficer.phone} onChange={(e) => setNewOfficer((p) => ({ ...p, phone: e.target.value }))} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
              <input required type="password" placeholder="Strong Password (8+ chars, Aa1!)" value={newOfficer.password} onChange={(e) => setNewOfficer((p) => ({ ...p, password: e.target.value }))} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
              <select value={newOfficer.departmentId} onChange={(e) => setNewOfficer((p) => ({ ...p, departmentId: e.target.value }))} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm">
                <option value="">Select Department (optional)</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
              <input placeholder="Office / Zone Address" value={newOfficer.address} onChange={(e) => setNewOfficer((p) => ({ ...p, address: e.target.value }))} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreateOfficer(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-[#14D0B0] text-white text-xs font-bold hover:bg-[#10B69A]">
                  Create Officer
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}

