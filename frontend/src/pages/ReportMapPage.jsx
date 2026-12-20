import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, Video, Mic, Plus, Building2, Check, ChevronRight } from 'lucide-react';
import { LocationPickerMap } from '../components/map/LocationPickerMap';
import { metaApi } from '../api/services';
import { DISTRICTS } from '../utils/formatters';
import { useToast } from '../context/ToastContext';

/**
 * Map & Upload At Site + Department Selection Dialog matching Reference #4 (Left & Right panels)
 */
export function ReportMapPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const incoming = location.state?.draft || {};
  const photoInputRef = useRef(null);

  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState(incoming.categoryId || '');
  const [selectedDeptId, setSelectedDeptId] = useState(incoming.departmentId || '');
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [district, setDistrict] = useState(incoming.district || 'New Delhi');
  const [comment, setComment] = useState(incoming.description || '');
  const [latitude, setLatitude] = useState(incoming.latitude || 28.6139391);
  const [longitude, setLongitude] = useState(incoming.longitude || 77.2090212);
  const [address, setAddress] = useState(incoming.address || 'Shiv Chowk, Central Ward, New Delhi');
  const [photos, setPhotos] = useState(incoming.photos || []);
  const [previews, setPreviews] = useState(incoming.previews || []);

  useEffect(() => {
    Promise.all([metaApi.categories(), metaApi.departments()])
      .then(([catRes, deptRes]) => {
        if (catRes?.success) {
          setCategories(catRes.data || []);
          if (!selectedCategoryId && catRes.data?.length) setSelectedCategoryId(catRes.data[0].id);
        }
        if (deptRes?.success) setDepartments(deptRes.data || []);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleMapPick = async (lat, lng) => {
    setLatitude(lat);
    setLongitude(lng);
    try {
      const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
      const data = await resp.json();
      if (data?.display_name) setAddress(data.display_name);
    } catch {
      setAddress(`${lat}, ${lng}`);
    }
  };

  const handleAddPhotos = (fileList) => {
    const valid = Array.from(fileList || []).filter((f) =>
      ['image/jpeg', 'image/png', 'image/webp'].includes(f.type)
    );
    if (!valid.length) return;
    const next = [...photos, ...valid].slice(0, 5);
    setPhotos(next);
    setPreviews(next.map((f) => URL.createObjectURL(f)));
    toast.success(`${valid.length} photo(s) attached.`);
  };

  const handleProceed = () => {
    const cat = categories.find((c) => String(c.id) === String(selectedCategoryId));
    const dept = departments.find((d) => String(d.id) === String(selectedDeptId));
    navigate('/report/details', {
      state: {
        draft: {
          categoryId: selectedCategoryId,
          categoryName: cat?.name || 'Civic Issue',
          departmentId: selectedDeptId || null,
          departmentName: dept?.name || '',
          district,
          description: comment,
          latitude,
          longitude,
          address,
          photos,
          previews,
        },
      },
    });
  };

  const selectedDept = departments.find((d) => String(d.id) === String(selectedDeptId));

  return (
    <div className="min-h-screen bg-slate-100 flex justify-center">
      <div className="w-full max-w-[560px] bg-white min-h-screen flex flex-col shadow-xl relative">
        {/* Top Interactive OpenStreetMap with circular royal blue back button (Ref #4) */}
        <div className="relative h-64 sm:h-72 bg-slate-200">
          <LocationPickerMap latitude={latitude} longitude={longitude} onChange={handleMapPick} height="100%" />
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="absolute top-4 left-4 z-[500] w-10 h-10 rounded-full bg-[#3668D6] text-white shadow-lg flex items-center justify-center hover:bg-[#1D56C7] transition"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="absolute bottom-3 left-3 right-3 z-[400] bg-white/95 backdrop-blur px-3 py-1.5 rounded-full shadow text-xs text-slate-700 truncate border border-slate-200">
            📍 {address || `${latitude}, ${longitude}`}
          </div>
        </div>

        {/* Emerald Green "Upload At Site" Bar matching Ref #4 */}
        <div className="bg-[#18B872] text-white px-5 py-3.5 flex items-center justify-between gap-2">
          <div>
            <div className="font-semibold text-base">Upload At Site</div>
            <div className="text-[11px] text-white/85">Tap pin on map to adjust location</div>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className="flex flex-col items-center gap-1 hover:opacity-90"
            >
              <span className="relative">
                <Camera className="w-6 h-6" />
                <Plus className="w-3 h-3 bg-white text-[#18B872] rounded-full absolute -top-1 -right-1.5" />
              </span>
              <span className="text-[10px] font-medium">Photo ({photos.length})</span>
            </button>
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className="flex flex-col items-center gap-1 hover:opacity-90"
              title="Upload additional image evidence"
            >
              <span className="relative">
                <Video className="w-6 h-6" />
                <Plus className="w-3 h-3 bg-white text-[#18B872] rounded-full absolute -top-1 -right-1.5" />
              </span>
              <span className="text-[10px] font-medium">Extra</span>
            </button>
            <button
              type="button"
              onClick={handleProceed}
              className="flex flex-col items-center gap-1 hover:opacity-90"
              title="Add voice message on next step"
            >
              <span className="relative">
                <Mic className="w-6 h-6" />
                <Plus className="w-3 h-3 bg-white text-[#18B872] rounded-full absolute -top-1 -right-1.5" />
              </span>
              <span className="text-[10px] font-medium">Audio</span>
            </button>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="hidden"
              onChange={(e) => handleAddPhotos(e.target.files)}
            />
          </div>
        </div>

        {/* Select Offense / Issue List (bilingual EN + HI matching Ref #4 Left) */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          <div className="px-5 py-3 bg-slate-50 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#18B872] uppercase tracking-wide">Select Offense / Issue</span>
            <button
              type="button"
              onClick={() => setDeptModalOpen(true)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D56C7] hover:underline"
            >
              <Building2 className="w-3.5 h-3.5" />
              {selectedDept ? selectedDept.name : 'Select Department'}
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {categories.map((cat) => {
            const active = String(selectedCategoryId) === String(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`w-full text-left px-5 py-3.5 flex items-center justify-between gap-3 transition ${
                  active ? 'bg-emerald-50 border-l-4 border-[#18B872]' : 'hover:bg-slate-50'
                }`}
              >
                <div>
                  <div className={`text-sm font-medium ${active ? 'text-[#0D7A4A]' : 'text-slate-800'}`}>
                    {cat.nameHi || cat.name}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">{cat.name}</div>
                </div>
                {active && <Check className="w-5 h-5 text-[#18B872] shrink-0" />}
              </button>
            );
          })}

          {/* Inline District + Quick Comment preview */}
          <div className="p-5 space-y-3 bg-slate-50/50">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">District / Zone</label>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#18B872]"
              >
                {DISTRICTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Comment (Max. 500 characters)</label>
              <input
                type="text"
                maxLength={500}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Brief landmark or note about the issue..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#18B872]"
              />
            </div>
          </div>
        </div>

        {/* Sticky Bottom Green "Send" Bar matching Ref #4 */}
        <button
          type="button"
          onClick={handleProceed}
          className="w-full py-4 bg-[#18B872] hover:bg-[#139E61] text-white font-bold text-base tracking-wide transition sticky bottom-0"
        >
          Send &amp; Continue
        </button>

        {/* Department Selection Modal matching Ref #4 (Right Panel) */}
        {deptModalOpen && (
          <div className="fixed inset-0 z-[1000] bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
            <div className="w-full max-w-sm max-h-[90dvh] flex flex-col bg-white rounded-2xl shadow-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h2 className="text-base font-bold text-slate-900">Select Department</h2>
                <p className="text-xs text-slate-500 mt-0.5">Choose responsible civic authority</p>
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {departments.map((dept) => {
                  const checked = String(selectedDeptId) === String(dept.id);
                  return (
                    <label
                      key={dept.id}
                      onClick={() => setSelectedDeptId(dept.id)}
                      className="flex items-start gap-3 px-5 py-3 cursor-pointer hover:bg-slate-50"
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition ${
                          checked ? 'bg-[#18B872] border-[#18B872] text-white' : 'border-slate-300'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <div>
                        <div className="text-sm font-medium text-slate-800">{dept.nameHi || dept.name}</div>
                        <div className="text-[11px] text-slate-500">{dept.name}</div>
                      </div>
                    </label>
                  );
                })}
              </div>
              <div className="px-5 py-3 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setDeptModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700"
                >
                  CANCEL
                </button>
                <button
                  type="button"
                  onClick={() => setDeptModalOpen(false)}
                  className="px-5 py-2 rounded-lg text-xs font-bold text-[#18B872] hover:bg-emerald-50"
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

