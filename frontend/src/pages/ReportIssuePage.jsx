import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CloudUpload, MapPin, CheckCircle2, ArrowRight, Loader2, Map, X } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { metaApi } from '../api/services';
import { EXAMPLE_GARBAGE_IMG, EXAMPLE_POTHOLE_IMG } from '../utils/formatters';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

/**
 * Report a Civic Issue screen matching Reference #2:
 * Clean top bar + atmospheric street/park backdrop + centered white card +
 * Issue Category dropdown + dashed blue Upload Photo dropzone + Example Images + Detect My Location button.
 */
export function ReportIssuePage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const fileInputRef = useRef(null);

  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState('');
  const [photos, setPhotos] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [address, setAddress] = useState('');
  const [detecting, setDetecting] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    metaApi
      .categories()
      .then((res) => {
        if (res?.success) setCategories(res.data || []);
      })
      .catch(() => {});
  }, []);

  const handleFiles = (fileList) => {
    const valid = Array.from(fileList || []).filter((f) =>
      ['image/jpeg', 'image/png', 'image/webp'].includes(f.type)
    );
    if (!valid.length) {
      toast.warning('Please upload JPG, PNG, or WEBP images.');
      return;
    }
    const nextFiles = [...photos, ...valid].slice(0, 5);
    setPhotos(nextFiles);
    setPreviews(nextFiles.map((f) => URL.createObjectURL(f)));
  };

  const removePhoto = (idx) => {
    const nextFiles = photos.filter((_, i) => i !== idx);
    setPhotos(nextFiles);
    setPreviews(nextFiles.map((f) => URL.createObjectURL(f)));
  };

  const detectLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(7));
        const lng = Number(pos.coords.longitude.toFixed(7));
        setLatitude(lat);
        setLongitude(lng);
        try {
          const resp = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
          );
          const data = await resp.json();
          setAddress(data?.display_name || `${lat}, ${lng}`);
        } catch {
          setAddress(`${lat}, ${lng}`);
        }
        toast.success('GPS location detected!');
        setDetecting(false);
      },
      () => {
        toast.warning('Location access denied. You can pick on the map or enter the address manually.');
        setDetecting(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const goNext = (targetRoute) => {
    const selectedCategory = categories.find((c) => String(c.id) === String(categoryId));
    navigate(targetRoute, {
      state: {
        draft: {
          categoryId: categoryId || (categories[0]?.id ?? ''),
          categoryName: selectedCategory?.name || '',
          photos,
          previews,
          latitude,
          longitude,
          address,
        },
      },
    });
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top white navbar matching Reference #2 */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-8 h-16 flex items-center justify-between sticky top-0 z-30">
        <Link to={user ? '/dashboard' : '/'} className="flex items-center gap-3">
          <BrandLogo variant="square" size={38} />
          <div className="leading-tight">
            <div className="font-bold text-slate-900 text-base">CivicLens AI</div>
            <div className="text-[11px] text-slate-500">See it. Snap it. Fix it.</div>
          </div>
        </Link>
        <div className="flex items-center gap-4 text-sm">
          <Link to="/track" className="text-slate-600 hover:text-[#1D56C7] font-medium hidden sm:inline">
            Track
          </Link>
          <Link to="/about" className="text-slate-600 hover:text-[#1D56C7] font-medium">
            About
          </Link>
        </div>
      </header>

      {/* Blurred street/park backdrop with centered rounded white card */}
      <div className="flex-1 report-backdrop py-6 px-4 sm:px-6 flex items-start sm:items-center justify-center">
        <div className="w-full max-w-[460px] bg-white rounded-[28px] shadow-2xl p-6 sm:p-8">
          <div className="text-center mb-6">
            <h1 className="text-2xl sm:text-[26px] font-bold text-slate-900 tracking-tight">
              Report a Civic Issue
            </h1>
            <p className="text-sm text-slate-500 mt-1.5">
              Help us improve your neighborhood in under 30 seconds.
            </p>
          </div>

          <div className="space-y-5">
            {/* Issue Category Dropdown */}
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                Issue Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-[#3668D6]/50 bg-white px-4 py-3 text-sm text-[#1D56C7] font-medium outline-none focus:border-[#1D56C7] focus:ring-2 focus:ring-[#1D56C7]/15"
              >
                <option value="">Select a category...</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Dashed Blue Upload Photo Dropzone */}
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                Upload Photo
              </label>
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handleFiles(e.dataTransfer.files);
                }}
                className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition ${
                  dragActive
                    ? 'border-[#1D56C7] bg-blue-50'
                    : 'border-[#3668D6]/60 bg-slate-50/40 hover:bg-blue-50/40'
                }`}
              >
                <CloudUpload className="w-8 h-8 mx-auto text-[#1D56C7] mb-2" />
                <p className="text-sm font-semibold text-[#1D56C7]">
                  Tap or Drag to Upload Image
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  JPG, PNG, WEBP • Up to 5 photos (10MB each)
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={(e) => handleFiles(e.target.files)}
                />
              </div>

              {previews.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {previews.map((src, i) => (
                    <div key={src} className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200">
                      <img src={src} alt={`upload-${i}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removePhoto(i)}
                        className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-black/60 text-white hover:bg-black"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Example Images matching Reference #2 */}
            <div>
              <p className="text-sm font-semibold text-[#1D56C7] mb-2">Example Images:</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="relative rounded-2xl overflow-hidden aspect-[4/3] shadow-sm border border-slate-200">
                  <img src={EXAMPLE_POTHOLE_IMG} alt="Pothole Example" className="w-full h-full object-cover" />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-2.5 py-2">
                    <span className="text-xs font-medium text-white">Pothole Example</span>
                  </div>
                </div>
                <div className="relative rounded-2xl overflow-hidden aspect-[4/3] shadow-sm border border-slate-200">
                  <img src={EXAMPLE_GARBAGE_IMG} alt="Garbage Example" className="w-full h-full object-cover" />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-2.5 py-2">
                    <span className="text-xs font-medium text-white">Garbage Example</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Your Location + Detect My Location pill button matching Reference #2 */}
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                Your Location
              </label>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={detectLocation}
                  disabled={detecting}
                  className="flex-1 py-3 px-5 rounded-xl bg-[#1D56C7] hover:bg-[#1746A5] text-white font-semibold text-sm shadow-md transition flex items-center justify-center gap-2 disabled:opacity-70"
                >
                  {detecting ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
                  {detecting ? 'Detecting GPS...' : 'Detect My Location'}
                </button>
                <div
                  className={`w-9 h-9 rounded-full border-2 flex items-center justify-center shrink-0 transition ${
                    latitude != null
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-600'
                      : 'border-[#1D56C7]/50 text-[#1D56C7]'
                  }`}
                  title={latitude != null ? `Captured: ${latitude}, ${longitude}` : 'Location not captured yet'}
                >
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>
              {address && (
                <p className="text-xs text-slate-600 mt-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 line-clamp-2">
                  {address}
                </p>
              )}
            </div>

            {/* Continue actions linking Reference #2 → Reference #4 (Map) and Reference #5 (Details) */}
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => goNext('/report/map')}
                className="py-3 px-4 rounded-xl border border-[#18B872] text-[#18B872] hover:bg-emerald-50 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition"
              >
                <Map className="w-4 h-4" />
                Pin on Map
              </button>
              <button
                type="button"
                onClick={() => goNext('/report/details')}
                className="py-3 px-4 rounded-xl bg-[#14D0B0] hover:bg-[#10B69A] text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-pill transition"
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

