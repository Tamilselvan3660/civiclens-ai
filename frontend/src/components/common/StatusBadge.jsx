import React from 'react';
import { CheckCircle2, Clock, RefreshCw, AlertCircle, UserCheck, Star } from 'lucide-react';
import { getStatusMeta } from '../../utils/formatters';

export function StatusBadge({ status, solid = true }) {
  const meta = getStatusMeta(status);
  const Icon =
    status === 'RESOLVED'
      ? CheckCircle2
      : status === 'IN_PROGRESS'
      ? RefreshCw
      : status === 'ASSIGNED'
      ? UserCheck
      : status === 'REJECTED'
      ? AlertCircle
      : Clock;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${
        solid ? meta.pill : `${meta.bg} ${meta.text}`
      }`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      {meta.label}
    </span>
  );
}

export function StarRating({ value = 0, onChange, readOnly = false, size = 18 }) {
  return (
    <div className="inline-flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = n <= Number(value || 0);
        return (
          <button
            key={n}
            type="button"
            disabled={readOnly}
            onClick={() => onChange?.(n)}
            className={`${readOnly ? 'cursor-default' : 'cursor-pointer hover:scale-110'} transition`}
            aria-label={`Rate ${n} stars`}
          >
            <Star
              style={{ width: size, height: size }}
              className={filled ? 'fill-[#FFA93A] text-[#FFA93A]' : 'fill-slate-200 text-slate-200'}
            />
          </button>
        );
      })}
    </div>
  );
}

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-slate-500">
      <div className="w-8 h-8 border-4 border-slate-200 border-t-[#3668D6] rounded-full animate-spin" />
      <p className="text-sm mt-3 font-medium">{label}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-2xl bg-white border border-slate-100 shadow-soft">
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <h3 className="text-base font-semibold text-slate-800">{title}</h3>
      {description && <p className="text-sm text-slate-500 mt-1 max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

