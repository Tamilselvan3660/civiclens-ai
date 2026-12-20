import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Phone,
  MapPin,
  Calendar,
  Clock,
  Camera,
  CheckCircle2,
  ShieldCheck,
  Loader2,
  Volume2,
  ExternalLink,
} from 'lucide-react';
import { AppShell } from '../components/common/AppShell';
import { StatusBadge, LoadingSpinner, StarRating } from '../components/common/StatusBadge';
import { LocationPickerMap } from '../components/map/LocationPickerMap';
import { complaintApi, officerApi, adminApi } from '../api/services';
import { getApiError, resolveMediaUrl } from '../api/client';
import { formatDate, formatTime, formatDateTime } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

/**
 * Complaint Information & Work Proof screen matching Reference #3 (Center Panel):
 * Provider/Officer card with call button, Status + Complaint No, Complaint At + Get Direction,
 * Work Started Proof row, Work End Proof row, Live Status History Timeline, and Role Actions.
 */
export function ComplaintDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const startProofRef = useRef(null);
  const endProofRef = useRef(null);

  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [remarks, setRemarks] = useState('');
  const [updating, setUpdating] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [officers, setOfficers] = useState([]);
  const [assignOfficerId, setAssignOfficerId] = useState('');
  const [feedback, setFeedback] = useState('');
  const [ratingVal, setRatingVal] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await complaintApi.getById(id);
      if (res?.success) {
        setComplaint(res.data);
        setRatingVal(res.data.citizenRating || 0);
        setFeedback(res.data.citizenFeedback || '');
      }
    } catch (err) {
      setError(getApiError(err, 'Unable to load complaint details'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
    if (user?.role === 'ADMIN') {
      adminApi.getOfficers().then((r) => r?.success && setOfficers(r.data || [])).catch(() => {});
    }
  }, [load, user?.role]);

  const canManageProofs =
    user?.role === 'ADMIN' ||
    (user?.role === 'OFFICER' && complaint?.assignedOfficer?.id === user?.id);

  const handleUploadProof = async (mediaType, fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    setUpdating(true);
    try {
      await officerApi.uploadProof(complaint.id, mediaType, files);
      toast.success('Proof image uploaded!');
      await load();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to upload proof'));
    } finally {
      setUpdating(false);
    }
  };

  const handleStatusUpdate = async (newStatus) => {
    setUpdating(true);
    try {
      const fn = user?.role === 'ADMIN' ? adminApi.updateStatus : officerApi.updateStatus;
      await fn(complaint.id, {
        status: newStatus,
        remarks: remarks.trim() || `Status updated to ${newStatus.replace('_', ' ')}`,
      });
      setRemarks('');
      toast.success(`Complaint marked as ${newStatus.replace('_', ' ')}`);
      await load();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to update status'));
    } finally {
      setUpdating(false);
    }
  };

  const handleAssign = async () => {
    if (!assignOfficerId) return;
    setUpdating(true);
    try {
      await adminApi.assignOfficer(complaint.id, {
        officerId: Number(assignOfficerId),
        notes: remarks.trim() || 'Assigned via Complaint Information screen',
      });
      setRemarks('');
      setAssignOfficerId('');
      toast.success('Officer assigned successfully');
      await load();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to assign officer'));
    } finally {
      setUpdating(false);
    }
  };

  const handleRate = async (value) => {
    setRatingVal(value);
    try {
      await complaintApi.rate(complaint.id, { rating: value, feedback });
      toast.success('Thanks for rating this resolution!');
      load();
    } catch (err) {
      toast.error(getApiError(err, 'Could not submit rating'));
    }
  };

  if (loading) {
    return (
      <AppShell maxWidth="max-w-3xl">
        <LoadingSpinner label="Loading complaint information..." />
      </AppShell>
    );
  }

  if (error || !complaint) {
    return (
      <AppShell maxWidth="max-w-3xl">
        <div className="bg-white rounded-2xl p-8 text-center border border-rose-100 shadow-soft">
          <p className="text-rose-600 font-semibold">{error || 'Complaint not found'}</p>
          <button
            onClick={() => navigate(-1)}
            className="mt-4 px-5 py-2 rounded-full bg-[#3668D6] text-white text-sm font-semibold"
          >
            Go Back
          </button>
        </div>
      </AppShell>
    );
  }

  const issuePhotos = (complaint.media || []).filter((m) => m.mediaType === 'ISSUE_PHOTO');
  const startedProofs = (complaint.media || []).filter((m) => m.mediaType === 'WORK_STARTED_PROOF');
  const endProofs = (complaint.media || []).filter((m) => m.mediaType === 'WORK_END_PROOF');
  const voiceNotes = (complaint.media || []).filter((m) => m.mediaType === 'VOICE_NOTE');

  const mapsUrl =
    complaint.latitude != null && complaint.longitude != null
      ? `https://www.openstreetmap.org/?mlat=${complaint.latitude}&mlon=${complaint.longitude}#map=16/${complaint.latitude}/${complaint.longitude}`
      : `https://www.openstreetmap.org/search?query=${encodeURIComponent(complaint.address)}`;

  return (
    <AppShell maxWidth="max-w-3xl">
      <div className="bg-white rounded-[28px] shadow-card border border-slate-100 overflow-hidden">
        {/* Top bar matching Ref #3 Center */}
        <div className="px-5 h-16 flex items-center justify-between border-b border-slate-100">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-2 -ml-2 rounded-full text-slate-800 hover:bg-slate-100"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold text-slate-900">Complaint Information</h1>
          <div className="w-9" />
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Provider / Assigned Officer Card matching Ref #3 Center */}
          <div>
            <p className="text-xs font-semibold text-slate-500 mb-2">
              {complaint.assignedOfficer ? 'Assigned Officer' : 'Department / Routing'}
            </p>
            <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-slate-100 shadow-soft bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#18B872] font-bold shrink-0">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 text-sm truncate">
                    {complaint.assignedOfficer?.fullName || complaint.department?.name || 'Pending Assignment'}
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {complaint.assignedOfficer?.departmentName || complaint.category?.name}
                  </div>
                </div>
              </div>
              {complaint.assignedOfficer?.phone && (
                <a
                  href={`tel:${complaint.assignedOfficer.phone}`}
                  className="w-10 h-10 rounded-xl bg-[#FFF3E0] text-[#FFA93A] flex items-center justify-center shrink-0 hover:bg-[#FFA93A] hover:text-white transition"
                  title={`Call ${complaint.assignedOfficer.phone}`}
                >
                  <Phone className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          {/* Status & Complaint No row matching Ref #3 Center */}
          <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-y border-slate-100">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-slate-600">Status :</span>
              <StatusBadge status={complaint.status} />
            </div>
            <div className="text-sm font-medium text-slate-600">
              Complaint No :{' '}
              <span className="text-[#E5A93C] font-bold">{complaint.trackingId}</span>
            </div>
          </div>

          {/* Complaint Title + Description */}
          <div>
            <h2 className="text-lg font-bold text-slate-900">{complaint.title}</h2>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">{complaint.description}</p>
            {issuePhotos.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2.5">
                {issuePhotos.map((img) => (
                  <a key={img.id} href={resolveMediaUrl(img.fileUrl)} target="_blank" rel="noreferrer">
                    <img
                      src={resolveMediaUrl(img.fileUrl)}
                      alt={img.originalFilename}
                      className="w-24 h-24 object-cover rounded-xl border border-slate-200 hover:opacity-90 transition"
                    />
                  </a>
                ))}
              </div>
            )}
            {voiceNotes.length > 0 && (
              <div className="mt-3 space-y-2">
                {voiceNotes.map((v) => (
                  <div key={v.id} className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <Volume2 className="w-4 h-4 text-[#0E6AC7] shrink-0" />
                    <audio controls src={resolveMediaUrl(v.fileUrl)} className="h-8 w-full" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Complaint At + Get Direction matching Ref #3 Center */}
          <div className="space-y-2.5 pt-1">
            <p className="text-sm font-bold text-slate-800">Complaint At</p>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 text-sm text-slate-600">
                <MapPin className="w-4 h-4 text-[#FFA93A] shrink-0 mt-0.5" />
                <span>
                  {complaint.address}
                  {complaint.district ? `, ${complaint.district}` : ''}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowMap((v) => !v)}
                  className="text-xs font-semibold text-[#E5A93C] hover:underline"
                >
                  {showMap ? 'Hide Map' : 'Get Direction'}
                </button>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-slate-400 hover:text-[#1D56C7]"
                  title="Open in OpenStreetMap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#FFA93A]" />
                {formatDate(complaint.submittedAt)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#FFA93A]" />
                {formatTime(complaint.submittedAt)}
              </span>
            </div>

            {showMap && (
              <div className="pt-2">
                <LocationPickerMap
                  latitude={complaint.latitude || 28.6139391}
                  longitude={complaint.longitude || 77.2090212}
                  readOnly
                  height="220px"
                />
              </div>
            )}
          </div>

          {/* Work Started Proof row matching Ref #3 Center */}
          <div className="space-y-2.5 pt-2">
            <p className="text-sm font-bold text-slate-800">Work Started Proof</p>
            <div className="flex flex-wrap items-center gap-3">
              {canManageProofs && (
                <>
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => startProofRef.current?.click()}
                    className="w-16 h-16 rounded-xl bg-[#FFF3E0] text-[#FFA93A] flex flex-col items-center justify-center hover:bg-[#FFA93A] hover:text-white transition border border-[#FFA93A]/30"
                    title="Upload Work Started Proof"
                  >
                    <Camera className="w-5 h-5" />
                  </button>
                  <input
                    ref={startProofRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="hidden"
                    onChange={(e) => handleUploadProof('WORK_STARTED_PROOF', e.target.files)}
                  />
                </>
              )}
              {startedProofs.map((img) => (
                <a key={img.id} href={resolveMediaUrl(img.fileUrl)} target="_blank" rel="noreferrer">
                  <img
                    src={resolveMediaUrl(img.fileUrl)}
                    alt="Work started proof"
                    className="w-16 h-16 object-cover rounded-xl border border-slate-200"
                  />
                </a>
              ))}
              {!startedProofs.length && !canManageProofs && (
                <span className="text-xs text-slate-400">No work started proof uploaded yet.</span>
              )}
            </div>
          </div>

          {/* Work End Proof row matching Ref #3 Center */}
          <div className="space-y-2.5 pt-1">
            <p className="text-sm font-bold text-slate-800">Work End Proof</p>
            <div className="flex flex-wrap items-center gap-3">
              {canManageProofs && (
                <>
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => endProofRef.current?.click()}
                    className="w-16 h-16 rounded-xl bg-[#FFF3E0] text-[#FFA93A] flex flex-col items-center justify-center hover:bg-[#FFA93A] hover:text-white transition border border-[#FFA93A]/30"
                    title="Upload Work End Proof"
                  >
                    <Camera className="w-5 h-5" />
                  </button>
                  <input
                    ref={endProofRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="hidden"
                    onChange={(e) => handleUploadProof('WORK_END_PROOF', e.target.files)}
                  />
                </>
              )}
              {endProofs.map((img) => (
                <a key={img.id} href={resolveMediaUrl(img.fileUrl)} target="_blank" rel="noreferrer">
                  <img
                    src={resolveMediaUrl(img.fileUrl)}
                    alt="Work end proof"
                    className="w-16 h-16 object-cover rounded-xl border border-slate-200"
                  />
                </a>
              ))}
              {!endProofs.length && !canManageProofs && (
                <span className="text-xs text-slate-400">No completion proof uploaded yet.</span>
              )}
            </div>
          </div>

          {/* Resolution Remarks */}
          {complaint.resolutionRemarks && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 mb-1">
                <CheckCircle2 className="w-4 h-4" /> Resolution Remarks
              </div>
              <p className="text-sm text-emerald-900">{complaint.resolutionRemarks}</p>
            </div>
          )}

          {/* Status History Timeline */}
          <div className="pt-2">
            <p className="text-sm font-bold text-slate-800 mb-3">Status History</p>
            <div className="space-y-3 border-l-2 border-slate-200 ml-2 pl-4">
              {(complaint.statusHistory || []).map((h) => (
                <div key={h.id} className="relative">
                  <span className="w-3 h-3 rounded-full bg-[#3668D6] border-2 border-white shadow absolute -left-[23px] top-1" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800">
                      {h.newStatus.replace('_', ' ')}
                    </span>
                    <span className="text-[11px] text-slate-400">{formatDateTime(h.createdAt)}</span>
                  </div>
                  {h.remarks && <p className="text-xs text-slate-600 mt-0.5">{h.remarks}</p>}
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    By {h.changedByName} ({h.changedByRole})
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Citizen Rating Section */}
          {user?.role === 'CITIZEN' && complaint.citizen?.id === user?.id && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
              <p className="text-xs font-bold text-slate-700">Rate resolution experience</p>
              <StarRating value={ratingVal} onChange={handleRate} size={22} />
              <input
                type="text"
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Optional feedback comment..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#FFA93A]"
              />
            </div>
          )}

          {/* Admin Assign Officer Panel */}
          {user?.role === 'ADMIN' && (
            <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-3">
              <p className="text-xs font-bold text-[#1D56C7]">Assign / Reassign Officer</p>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={assignOfficerId}
                  onChange={(e) => setAssignOfficerId(e.target.value)}
                  className="flex-1 rounded-xl border border-blue-200 bg-white px-3 py-2.5 text-sm outline-none"
                >
                  <option value="">Select field officer...</option>
                  {officers
                    .filter((o) => o.active)
                    .map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.fullName} {o.departmentName ? `(${o.departmentName})` : ''}
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  disabled={!assignOfficerId || updating}
                  onClick={handleAssign}
                  className="px-5 py-2.5 rounded-xl bg-[#1D56C7] text-white text-sm font-semibold hover:bg-[#1746A5] disabled:opacity-50"
                >
                  Assign
                </button>
              </div>
            </div>
          )}

          {/* Officer / Admin Status Controls + Bottom Amber Pill CTA matching Ref #3 Center */}
          {canManageProofs && (
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <textarea
                rows={2}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Add progress remarks or resolution details..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#FFA93A]"
              />
              <div className="flex flex-wrap gap-2.5">
                {complaint.status !== 'IN_PROGRESS' && complaint.status !== 'RESOLVED' && (
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => handleStatusUpdate('IN_PROGRESS')}
                    className="flex-1 py-3 rounded-xl bg-[#1E88E5] hover:bg-[#1976D2] text-white font-bold text-sm transition flex items-center justify-center gap-1.5"
                  >
                    {updating && <Loader2 className="w-4 h-4 animate-spin" />}
                    Mark In Progress
                  </button>
                )}
                {complaint.status !== 'RESOLVED' && (
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => handleStatusUpdate('RESOLVED')}
                    className="flex-1 py-3 rounded-xl bg-[#FFA93A] hover:bg-[#F59820] text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-1.5"
                  >
                    {updating && <Loader2 className="w-4 h-4 animate-spin" />}
                    Completed
                  </button>
                )}
                {complaint.status !== 'REJECTED' && complaint.status !== 'RESOLVED' && (
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => handleStatusUpdate('REJECTED')}
                    className="px-4 py-3 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 font-semibold text-xs transition"
                  >
                    Reject
                  </button>
                )}
              </div>
            </div>
          )}

          {complaint.status === 'RESOLVED' && !canManageProofs && (
            <div className="w-full py-3.5 rounded-xl bg-[#FFA93A] text-white text-center font-bold text-sm shadow-sm">
              Completed
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

