import React from 'react';

export function BrandLogo({ size = 40, variant = 'emblem', className = '' }) {
  if (variant === 'square') {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-[#2757C7] to-[#1D48B0] shadow-sm ${className}`}
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 36 36" className="w-[65%] h-[65%]" fill="none">
          <path
            d="M18 4L6 10.5v8.2c0 7.2 5.1 12.6 12 14.3 6.9-1.7 12-7.1 12-14.3v-8.2L18 4z"
            fill="#ffffff"
          />
          <circle cx="18" cy="17.5" r="5" fill="#1D56C7" />
          <circle cx="18" cy="17.5" r="2.2" fill="#14D0B0" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center justify-center rounded-full bg-white shadow-card ${className}`}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 48 48" className="w-[68%] h-[68%]" fill="none">
        <defs>
          <linearGradient id="clGrad" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
            <stop stopColor="#14D0B0" />
            <stop offset="1" stopColor="#2B63D9" />
          </linearGradient>
        </defs>
        <path
          d="M24 5C16.8 5 11 10.8 11 18c0 9.8 13 24 13 24s13-14.2 13-24c0-7.2-5.8-13-13-13z"
          fill="url(#clGrad)"
        />
        <circle cx="24" cy="18" r="6.2" fill="#ffffff" />
        <circle cx="24" cy="18" r="2.8" fill="#14D0B0" />
      </svg>
    </div>
  );
}

