import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, SearchCheck } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { getHomeRouteForRole } from '../utils/formatters';

/**
 * Splash Screen matching Reference #1 (Center Panel):
 * Full blue-to-teal diagonal gradient with concentric translucent rings around white circular emblem.
 */
export function SplashPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen splash-gradient relative overflow-hidden flex flex-col items-center justify-center px-6 py-10 text-white">
      {/* Subtle diagonal glass sheen */}
      <div className="pointer-events-none absolute -top-32 -left-32 w-[520px] h-[520px] rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 w-[480px] h-[480px] rounded-full bg-[#14D0B0]/30 blur-3xl" />

      {/* Concentric circles around logo emblem */}
      <div className="relative flex items-center justify-center my-6">
        <div className="w-72 h-72 sm:w-80 sm:h-80 rounded-full bg-white/10 pulse-ring-slow absolute" />
        <div className="w-52 h-52 sm:w-60 sm:h-60 rounded-full bg-white/15 pulse-ring absolute" />
        <BrandLogo size={118} className="relative z-10 shadow-2xl" />
      </div>

      <div className="relative z-10 text-center max-w-md mt-4">
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight drop-shadow-sm">
          CivicLens AI
        </h1>
        <p className="text-white/90 text-base sm:text-lg font-medium mt-2">
          See it. Snap it. Fix it.
        </p>
        <p className="text-white/80 text-sm mt-3 leading-relaxed">
          Report road damage, garbage, streetlights, drainage, and water issues in seconds — track every resolution live.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to={user ? getHomeRouteForRole(user.role) : '/login'}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-white text-[#1D56C7] font-bold text-sm shadow-xl hover:bg-slate-50 transition"
          >
            {user ? 'Go to Dashboard' : 'Sign In'}
            <ArrowRight className="w-4 h-4" />
          </Link>
          {!user && (
            <Link
              to="/register"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-[#14D0B0] text-white font-bold text-sm shadow-pill hover:bg-[#10B69A] transition border border-white/25"
            >
              Create Account
            </Link>
          )}
        </div>

        <Link
          to="/track"
          className="mt-5 inline-flex items-center gap-1.5 text-sm text-white/90 hover:text-white underline underline-offset-4 font-medium"
        >
          <SearchCheck className="w-4 h-4" />
          Track a complaint by token number
        </Link>
      </div>
    </div>
  );
}

