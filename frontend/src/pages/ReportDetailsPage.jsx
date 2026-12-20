import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, X, MapPin, Loader2, CheckCircle2 } from 'lucide-react';
import { complaintApi, metaApi } from '../api/services';
import { getApiError } from '../api/client';
import { VoiceRecorder } from '../components/complaints/VoiceRecorder';
import { DISTRICTS } from '../utils/formatters';
import { useToast } from '../context/ToastContext';

/**
 * Issue Detail Submission screen matching Reference #5 ("Road Maintenance"):
 * Back arrow + category title, Explain about situation* textarea, Image of situation dashed card
 * with Recapture Image button, Quick voice message dashed card, solid blue Submit button.
 */
export function ReportDetailsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const fileInputRef = useRef(null);
  const draft = location.state?.draft || {};

  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [categoryId, setCategoryId] = useState(draft.categoryId || '');
  const [departmentId, setDepartmentId] = useState(draft.departmentId || '');
  const [district, setDistrict] = useState(draft.district || 'New Delhi');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState(draft.description || '');
  const [address, setAddress] = useState(draft.address || '');
  const [latitude, setLatitude] = useState(draft.latitude ?? null);
  const [longitude, setLongitude] = useState(draft.longitude ?? null);
  const [priority, setPriority] = useState('MEDIUM');
  const [photos, setPhotos] = useState(draft.photos || []);
  const [previews, setPreviews] = useState(draft.previews || []);
  const [voiceFile, setVoiceFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdComplaint, setCreatedComplaint] = useState(null);

  useEffect(() => {
    Promise.all([metaApi.categories(), metaApi.departments()])
      .then(([catRes, deptRes]) => {
        if (catRes?.success) {
          setCategories(catRes.data || []);
          if (!categoryId && catRes.data?.length) setCategoryId(catRes.data[0].id);
        }
        if (deptRes?.success) setDepartments(deptRes.data || []);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedCategory = categories.find((c) => String(c.id) === String(categoryId));

  const handlePhotoPick = (fileList) => {
    const valid = Array.from(fileList || []).filter((f) =>
      ['image/jpeg', 'image/png', 'image/webp'].includes(f.type)
    );
    if (!valid.length) return;
    const next = [...photos, ...valid].slice(0, 5);
    setPhotos(next);
    setPreviews(next.map((f) => URL.createObjectURL(f)));
  };

  const removePhoto = (idx) => {
    const next = photos.filter((_, i) => i !== idx);
    setPhotos(next);
    setPreviews(next.map((f) => URL.createObjectURL(f)));
  };

  const handleDetectGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(7));
        const lng = Number(pos.coords.longitude.toFixed(7));
        setLatitude(lat);
        setLongitude(lng);
        try {
          const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
          const data = await resp.json();
          setAddress(data?.display_name || `${lat}, ${lng}`);
        } catch {
          setAddress(`${lat}, ${lng}`);
        }
        toast.success('Location captured.');
      },
      () => toast.warning('Could not detect GPS. Enter the address manually.')
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!categoryId) {
      setError('Please select an issue category.');
      return;
    }
    const finalTitle = title.trim() || `${selectedCategory?.name || 'Civic Issue'} Report`;
    if (description.trim().length < 5) {
      setError('Please explain the situation (at least 5 characters).');
      return;
    }
    if (!address.trim()) {
      setError('Please enter or detect the issue location address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await complaintApi.create({
        title: finalTitle,
        description: description.trim(),
        categoryId: Number(categoryId),
        departmentId: departmentId ? Number(departmentId) : null,
        district,
        address: address.trim(),
        latitude,
        longitude,
        priority,
      });

      const created = res.data;
      if (photos.length > 0) {
        await complaintApi.uploadMedia(created.id, 'ISSUE_PHOTO', photos);
      }
      if (voiceFile) {
        await complaintApi.uploadMedia(created.id, 'VOICE_NOTE', [voiceFile]);
      }

      setCreatedComplaint(created);
      toast.success(`Complaint submitted! Token ID: ${created.trackingId}`);
    } catch (err) {
      setError(getApiError(err, 'Failed to submit complaint'));
    } finally {
      setSubmitting(false);
    }
  };

  if (createdComplaint) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-[28px] shadow-card p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Complaint Submitted!</h1>
          <p className="text-sm text-slate-500 mt-1.5">
            Your civic issue has been logged and saved to the municipal tracking system.
          </p>
          <div className="mt-5 p-4 rounded-2xl bg-blue-50 border border-blue-100">
            <div className="text-xs text-[#1D56C7] font-semibold uppercase tracking-wide">Unique Tracking ID</div>
            <div className="text-xl font-extrabold text-[#1D56C7] mt-1 select-all">
              {createdComplaint.trackingId}
            </div>
          </div>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              onClick={() => navigate(`/complaints/${createdComplaint.id}`)}
              className="w-full py-3 rounded-xl bg-[#0E6AC7] hover:bg-[#0B56A2] text-white font-semibold text-sm transition"
            >
              View Complaint Information
            </button>
            <button
              onClick={() => navigate('/dashboard')}
              className="w-full py-3 rounded-xl border border-slate-200 text-slate-700 font-semibold text-sm hover:bg-slate-50 transition"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex justify-center">
      <div className="w-full max-w-[520px] bg-white min-h-screen shadow-xl flex flex-col">
        {/* Clean white top header matching Ref #5 */}
        <header className="sticky top-0 z-20 bg-white border-b border-slate-100 px-4 h-14 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-2 -ml-2 rounded-full text-slate-800 hover:bg-slate-100 transition"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="flex-1 text-center font-bold text-slate-900 text-base pr-7 truncate">
            {selectedCategory?.name || 'Road Maintenance'}
          </h1>
        </header>

        <form onSubmit={handleSubmit} className="flex-1 p-5 space-y-5">
          {error && (
            <div className="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          {/* Category + Title + Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0E6AC7]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0E6AC7]"
              >
                <option value="">Auto-assign</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Complaint Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`e.g., Large pothole near main market`}
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#0E6AC7]"
            />
          </div>

          {/* Explain about situation* matching Ref #5 */}
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              Explain about situation*
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="There is a big pothole in road near..."
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-800 outline-none focus:border-[#0E6AC7] resize-none"
            />
          </div>

          {/* Address + District + GPS */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">Location / Address *</label>
              <button
                type="button"
                onClick={handleDetectGps}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E6AC7] hover:underline"
              >
                <MapPin className="w-3.5 h-3.5" /> Detect GPS
              </button>
            </div>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street address, landmark, ward..."
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#0E6AC7]"
            />
            <div className="flex gap-2">
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#0E6AC7]"
              >
                {DISTRICTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-32 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#0E6AC7]"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
            {latitude != null && longitude != null && (
              <p className="text-[11px] text-emerald-700">
                GPS: {latitude}, {longitude}
              </p>
            )}
          </div>

          {/* Image of situation dashed card matching Ref #5 */}
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-2">
              Image of situation
            </label>
            <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-4 text-center">
              {previews.length > 0 ? (
                <div className="flex flex-wrap justify-center gap-3 mb-3">
                  {previews.map((src, i) => (
                    <div key={src} className="relative group">
                      <img
                        src={src}
                        alt={`Situation ${i + 1}`}
                        className="w-40 h-28 object-cover rounded-lg border border-slate-200 shadow-sm"
                      />
                      <button
                        type="button"
                        onClick={() => removePhoto(i)}
                        className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-white border border-slate-200 text-rose-500 shadow flex items-center justify-center hover:bg-rose-50"
                        aria-label="Remove image"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 mb-3">No image captured yet</p>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#0E6AC7] text-[#0E6AC7] text-sm font-semibold hover:bg-blue-50 transition"
              >
                <Camera className="w-4 h-4" />
                {previews.length > 0 ? 'Recapture / Add Image' : 'Capture / Upload Image'}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={(e) => handlePhotoPick(e.target.files)}
              />
            </div>
          </div>

          {/* Quick voice message matching Ref #5 */}
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-2">
              Quick voice message
            </label>
            <VoiceRecorder audioFile={voiceFile} onChange={setVoiceFile} />
          </div>

          {/* Solid Royal Blue Submit button matching Ref #5 */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl bg-[#0E6AC7] hover:bg-[#0B57A4] text-white font-bold text-base shadow-md transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
            {submitting ? 'Submitting...' : 'Submit'}
          </button>
        </form>
      </div>
    </div>
  );
}

