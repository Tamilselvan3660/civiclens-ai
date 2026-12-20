import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, KeyRound, Mail, Phone, AlertTriangle } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { FloatingInput } from '../components/common/FloatingInput';
import { authApi } from '../api/authApi';
import { getApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getHomeRouteForRole } from '../utils/formatters';

/**
 * Sign In screen matching Reference #1 (Right Panel)
 * Includes Password Login & OTP Login tabs + Remember Me + Forgot Password + logout-safe JWT auth.
 */
export function LoginPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { persistAuth } = useAuth();

  const [mode, setMode] = useState('password'); // 'password' | 'otp'
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  // OTP login state
  const [otpChannel, setOtpChannel] = useState('EMAIL');
  const [otpSent, setOtpSent] = useState(false);
  const [otpDelivery, setOtpDelivery] = useState(null);
  const [otpCode, setOtpCode] = useState('');
  const [cooldown, setCooldown] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setError('Enter your email/phone and password');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await authApi.login({ identifier: identifier.trim(), password, rememberMe });
      persistAuth(res.data.token, res.data.user, rememberMe);
      toast.success(`Welcome back, ${res.data.user.fullName}!`);
      navigate(getHomeRouteForRole(res.data.user.role));
    } catch (err) {
      setError(getApiError(err, 'Invalid credentials'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestOtp = async () => {
    if (!identifier.trim()) {
      setError('Enter your registered email or phone number first');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await authApi.requestOtpLogin({
        identifier: identifier.trim(),
        channel: otpChannel,
      });
      setOtpDelivery(res.data);
      setOtpSent(true);
      setCooldown(res.data?.resendCooldownSeconds || 60);
      if (res.data?.deliveryStatus === 'SENT') {
        toast.success(`OTP sent to ${res.data.targetMasked}`);
      } else {
        toast.warning(res.data?.deliveryMessage || 'External OTP delivery is not configured.');
      }
    } catch (err) {
      setError(getApiError(err, 'Could not request OTP'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtpLogin = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setError('Enter the 6-digit OTP code');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await authApi.verifyOtpLogin({
        identifier: identifier.trim(),
        channel: otpChannel,
        otp: otpCode.trim(),
        rememberMe,
      });
      persistAuth(res.data.token, res.data.user, rememberMe);
      toast.success(`Signed in as ${res.data.user.fullName}`);
      navigate(getHomeRouteForRole(res.data.user.role));
    } catch (err) {
      setError(getApiError(err, 'Invalid OTP'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSocialInfo = (provider) => {
    toast.info(`${provider} OAuth is not configured on this server. Use Email/Phone Password or OTP login.`);
  };

  return (
    <div className="min-h-screen splash-gradient flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[420px] bg-white rounded-[32px] shadow-2xl overflow-hidden">
        {/* Curved Royal Blue Header + Overlapping Emblem */}
        <div className="auth-header-bg h-36 relative flex items-end justify-center">
          <div className="absolute -bottom-1 left-0 right-0 h-14 bg-white rounded-t-[48%]" />
          <div className="relative z-10 -mb-6">
            <BrandLogo size={82} className="shadow-card border-4 border-white" />
          </div>
        </div>

        <div className="px-7 pt-9 pb-8">
          <div className="text-center mb-5">
            <h1 className="text-2xl font-bold text-slate-900">Sign In</h1>
            <p className="text-xs text-slate-400 mt-1">Please login to continue</p>
          </div>

          {/* Password / OTP Login Switch */}
          <div className="grid grid-cols-2 p-1 rounded-full bg-slate-100 mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('password');
                setError('');
              }}
              className={`py-2 rounded-full text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                mode === 'password' ? 'bg-white text-[#1D56C7] shadow-sm' : 'text-slate-500'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              Password
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('otp');
                setError('');
              }}
              className={`py-2 rounded-full text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                mode === 'otp' ? 'bg-white text-[#1D56C7] shadow-sm' : 'text-slate-500'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              OTP Login
            </button>
          </div>

          {error && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          {mode === 'password' ? (
            <form onSubmit={handlePasswordLogin} className="space-y-4">
              <FloatingInput
                label="Email or Phone"
                name="identifier"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Enter your email or mobile"
                autoComplete="username"
                required
              />
              <FloatingInput
                label="Password"
                type="password"
                name="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />

              <div className="flex items-center justify-between text-xs px-1">
                <label className="flex items-center gap-2 text-slate-500 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-slate-300 text-[#14D0B0] focus:ring-[#14D0B0]"
                  />
                  Remember me
                </label>
                <Link to="/forgot-password" className="text-[#E5A93C] font-semibold hover:underline">
                  Forgot password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-full bg-[#14D0B0] hover:bg-[#10B69A] text-white font-bold text-sm tracking-wide shadow-pill transition flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? 'SIGNING IN...' : 'SIGN IN'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtpLogin} className="space-y-4">
              <FloatingInput
                label="Email or Phone"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  setOtpSent(false);
                }}
                placeholder="Enter registered email or phone"
                required
              />

              <div className="flex gap-2">
                {['EMAIL', 'PHONE'].map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setOtpChannel(ch)}
                    className={`flex-1 py-2 rounded-full border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                      otpChannel === ch
                        ? 'border-[#3668D6] bg-blue-50 text-[#1D56C7]'
                        : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    {ch === 'EMAIL' ? <Mail className="w-3.5 h-3.5" /> : <Phone className="w-3.5 h-3.5" />}
                    {ch === 'EMAIL' ? 'Email OTP' : 'SMS OTP'}
                  </button>
                ))}
              </div>

              {otpDelivery && otpDelivery.deliveryStatus !== 'SENT' && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] leading-snug">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                  <div>
                    <p className="font-semibold">Provider status: {otpDelivery.deliveryStatus}</p>
                    <p className="mt-0.5">{otpDelivery.deliveryMessage}</p>
                  </div>
                </div>
              )}

              {!otpSent ? (
                <button
                  type="button"
                  onClick={handleRequestOtp}
                  disabled={submitting}
                  className="w-full py-3.5 rounded-full bg-[#3668D6] hover:bg-[#1D56C7] text-white font-bold text-sm transition flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  REQUEST OTP
                </button>
              ) : (
                <>
                  <FloatingInput
                    label="6-Digit OTP"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Enter 6-digit code"
                    required
                  />
                  <div className="flex items-center justify-between text-xs px-2">
                    <span className="text-slate-500">Sent to: {otpDelivery?.targetMasked}</span>
                    <button
                      type="button"
                      disabled={cooldown > 0 || submitting}
                      onClick={handleRequestOtp}
                      className="text-[#E5A93C] font-semibold disabled:text-slate-400"
                    >
                      {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                    </button>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 rounded-full bg-[#14D0B0] hover:bg-[#10B69A] text-white font-bold text-sm shadow-pill transition flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    VERIFY & SIGN IN
                  </button>
                </>
              )}
            </form>
          )}

          {/* Social sign-in row matching Ref #1 (Right Panel) */}
          <div className="mt-6 text-center">
            <p className="text-[11px] text-slate-400 mb-3">or Sign in via</p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => handleSocialInfo('Facebook')}
                className="w-9 h-9 rounded-full bg-[#3b5998] text-white font-bold text-sm hover:opacity-90 transition"
                title="Facebook OAuth (optional setup)"
              >
                f
              </button>
              <button
                type="button"
                onClick={() => handleSocialInfo('Google')}
                className="w-9 h-9 rounded-full bg-[#ea4335] text-white font-bold text-sm hover:opacity-90 transition"
                title="Google OAuth (optional setup)"
              >
                G
              </button>
              <button
                type="button"
                onClick={() => handleSocialInfo('SSO')}
                className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] text-white font-bold text-xs hover:opacity-90 transition"
                title="Civic SSO (optional setup)"
              >
                ID
              </button>
            </div>
          </div>

          <p className="text-center text-xs text-slate-500 mt-5">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="text-[#E5A93C] font-semibold hover:underline">
              Sign Up
            </Link>
          </p>

          <p className="text-center text-[11px] text-slate-400 mt-3">
            <Link to="/track" className="hover:text-[#3668D6] underline underline-offset-2">
              Track complaint without logging in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

