import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/**
 * Pill-shaped floating-label input matching Reference #1 (Sign Up & Sign In screens)
 */
export function FloatingInput({
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  error,
  name,
  autoComplete,
  required = false,
  disabled = false,
}) {
  const [showPwd, setShowPwd] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword ? (showPwd ? 'text' : 'password') : type;

  return (
    <div className="w-full">
      <div className="relative">
        <label
          className={`absolute left-5 -top-2.5 px-1.5 bg-white text-[11px] font-medium z-10 ${
            error ? 'text-rose-500' : 'text-slate-500'
          }`}
        >
          {label}
        </label>
        <input
          name={name}
          type={inputType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          className={`w-full rounded-full border bg-white px-5 py-3 text-sm text-slate-800 placeholder:text-slate-300 outline-none transition ${
            isPassword ? 'pr-12' : ''
          } ${
            error
              ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-100'
              : 'border-slate-200 focus:border-[#14D0B0] focus:ring-2 focus:ring-[#14D0B0]/15'
          } disabled:bg-slate-50 disabled:text-slate-400`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPwd((v) => !v)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
            aria-label={showPwd ? 'Hide password' : 'Show password'}
          >
            {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
      {error && <p className="text-[11px] text-rose-500 mt-1 ml-4">{error}</p>}
    </div>
  );
}

