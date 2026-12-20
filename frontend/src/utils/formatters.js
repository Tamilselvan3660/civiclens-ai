export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

export function getStatusMeta(status) {
  switch (String(status || '').toUpperCase()) {
    case 'SUBMITTED':
      return { label: 'Submitted', bg: 'bg-slate-100', text: 'text-slate-700', dot: 'bg-slate-500', pill: 'bg-slate-500 text-white' };
    case 'OPEN':
      return { label: 'Open', bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500', pill: 'bg-[#18B872] text-white' };
    case 'ASSIGNED':
      return { label: 'Assigned', bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-500', pill: 'bg-[#FFA93A] text-white' };
    case 'IN_PROGRESS':
      return { label: 'In Started', bg: 'bg-sky-50', text: 'text-[#1E88E5]', dot: 'bg-[#1E88E5]', pill: 'bg-[#1E88E5] text-white' };
    case 'RESOLVED':
      return { label: 'Resolved', bg: 'bg-green-50', text: 'text-[#43A047]', dot: 'bg-[#43A047]', pill: 'bg-[#43A047] text-white' };
    case 'REJECTED':
      return { label: 'Rejected', bg: 'bg-rose-50', text: 'text-rose-700', dot: 'bg-rose-500', pill: 'bg-rose-600 text-white' };
    default:
      return { label: status || 'Unknown', bg: 'bg-slate-100', text: 'text-slate-600', dot: 'bg-slate-400', pill: 'bg-slate-500 text-white' };
  }
}

export function evaluatePasswordStrength(pwd) {
  const s = pwd || '';
  const checks = {
    length: s.length >= 8,
    upper: /[A-Z]/.test(s),
    lower: /[a-z]/.test(s),
    digit: /\d/.test(s),
    special: /[^A-Za-z0-9]/.test(s),
  };
  const score = Object.values(checks).filter(Boolean).length;
  const label = score <= 2 ? 'Weak' : score === 3 ? 'Fair' : score === 4 ? 'Good' : 'Strong';
  const color = score <= 2 ? 'bg-rose-500' : score === 3 ? 'bg-amber-500' : score === 4 ? 'bg-sky-500' : 'bg-emerald-500';
  return { checks, score, label, color, valid: score === 5 };
}

export function getHomeRouteForRole(role) {
  if (role === 'ADMIN') return '/admin';
  if (role === 'OFFICER') return '/officer';
  return '/dashboard';
}

export const DISTRICTS = [
  'New Delhi',
  'Central Delhi',
  'North Delhi',
  'South Delhi',
  'East Delhi',
  'West Delhi',
  'North West Delhi',
  'South West Delhi',
  'Shahdara',
];

// Realistic SVG data-URI preview cards for "Example Images" shown on Reference #2 (no broken external URLs)
export const EXAMPLE_POTHOLE_IMG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260">
    <defs>
      <linearGradient id="asph" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#8b929a"/>
        <stop offset="100%" stop-color="#4e555e"/>
      </linearGradient>
      <radialGradient id="hole" cx="50%" cy="55%" r="48%">
        <stop offset="0%" stop-color="#7c96a8"/>
        <stop offset="55%" stop-color="#445460"/>
        <stop offset="85%" stop-color="#1e2429"/>
        <stop offset="100%" stop-color="#2c3136"/>
      </radialGradient>
    </defs>
    <rect width="400" height="260" fill="url(#asph)"/>
    <path d="M55,148 C65,98 165,86 245,98 C320,108 350,132 340,168 C325,204 235,214 148,205 C78,198 48,176 55,148Z" fill="#272c31" stroke="#3c4249" stroke-width="5"/>
    <ellipse cx="198" cy="152" rx="112" ry="44" fill="url(#hole)"/>
    <ellipse cx="185" cy="142" rx="68" ry="18" fill="#a8c0cf" opacity="0.38"/>
    <path d="M90,175 Q140,192 200,185 T312,165" stroke="#181b1e" stroke-width="3" fill="none" opacity="0.65"/>
  </svg>`);

export const EXAMPLE_GARBAGE_IMG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260">
    <defs>
      <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#a8b4be"/>
        <stop offset="62%" stop-color="#8b7d72"/>
        <stop offset="100%" stop-color="#765c53"/>
      </linearGradient>
    </defs>
    <rect width="400" height="260" fill="url(#wall)"/>
    <rect x="0" y="160" width="400" height="100" fill="#a37a6f"/>
    <rect x="195" y="18" width="128" height="132" rx="12" fill="#2d343d" stroke="#1e2329" stroke-width="4"/>
    <line x1="215" y1="22" x2="215" y2="146" stroke="#64707d" stroke-width="5"/>
    <line x1="242" y1="22" x2="242" y2="146" stroke="#64707d" stroke-width="5"/>
    <line x1="269" y1="22" x2="269" y2="146" stroke="#64707d" stroke-width="5"/>
    <line x1="296" y1="22" x2="296" y2="146" stroke="#64707d" stroke-width="5"/>
    <ellipse cx="185" cy="180" rx="60" ry="30" fill="#1e242b"/>
    <ellipse cx="245" cy="186" rx="52" ry="26" fill="#2b3f2f"/>
    <path d="M120,175 Q148,142 185,165 Q208,188 165,205 Z" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="2"/>
    <path d="M225,160 Q260,136 285,172 Q268,200 225,192 Z" fill="#e2e8f0"/>
    <circle cx="152" cy="194" r="14" fill="#d9f99d"/>
    <rect x="275" y="168" width="42" height="24" rx="5" fill="#94a3b8" transform="rotate(-14 275 168)"/>
  </svg>`);

