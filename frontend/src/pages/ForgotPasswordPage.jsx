import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Mail, Phone, AlertTriangle } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { FloatingInput } from '../components/common/FloatingInput';
import { authApi } from '../api/authApi';
import { getApiError } from '../api/client';
import { evaluatePasswordStrength } from '../utils/formatters';
import { useToast } from '../context/ToastContext';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [step, setStep] = useState(1); // 1: request OTP, 2: verify OTP & set new password
  const [identifier, setIdentifier] = useState('');
  const [channel, setChannel] = useState('EMAIL');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [delivery, setDelivery] = useState(null);
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const strength = evaluatePasswordStrength(newPassword);

  const handleRequestOtp = async (e) => {
    e?.preventDefault();
    if (!identifier.trim()) {
      setError('Enter your registered email or phone number');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await authApi.forgotPassword({ identifier: identifier.trim(), channel });
      setDelivery(res.data);
      setCooldown(res.data.resendCooldownSeconds || 60);
      setStep(2);
      if (res.data.deliveryStatus === 'SENT') {
        toast.success(`Reset OTP sent to ${res.data.targetMasked}`);
      } else {
        toast.warning(res.data.deliveryMessage);
      }
    } catch (err) {
      setError(getApiError(err, 'Could not initiate password reset'));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Enter the 6-digit OTP');
      return;
    }
    if (!strength.valid) {
      setError('Password must have 8+ characters with upper, lower, digit, and symbol');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await authApi.resetPassword({
        identifier: identifier.trim(),
        channel,
        otp: otp.trim(),
        newPassword,
        confirmPassword,
      });
      toast.success('Password reset successfully! Please sign in.');
      navigate('/login');
    } catch (err) {
      setError(getApiError(err, 'Password reset failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen splash-gradient flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[420px] bg-white rounded-[32px] shadow-2xl overflow-hidden">
        <div className="auth-header-bg h-32 relative flex items-end justify-center">
          <Link to="/login" className="absolute top-5 left-5 p-2 rounded-full bg-white/15 text-white hover:bg-white/25 transition">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="absolute -bottom-1 left-0 right-0 h-14 bg-white rounded-t-[48%]" />
          <div className="relative z-10 -mb-6">
            <BrandLogo size={76} className="shadow-card border-4 border-white" />
          </div>
        </div>

        <div className="px-7 pt-9 pb-8">
          <div className="text-center mb-5">
            <h1 className="text-xl font-bold text-slate-900">Forgot Password</h1>
            <p className="text-xs text-slate-500 mt-1">
              {step === 1 ? 'Verify your account with a 6-digit OTP' : 'Enter the OTP and choose a strong new password'}
            </p>
          </div>

          {error && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          {delivery && delivery.deliveryStatus !== 'SENT' && (
            <div className="mb-4 flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] leading-snug">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
              <span>
                <strong>{delivery.deliveryStatus}:</strong> {delivery.deliveryMessage}
              </span>
            </div>
          )}

          {step === 1 ? (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <FloatingInput
                label="Email or Phone"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Enter registered email or mobile"
                required
              />
              <div className="flex gap-2">
                {['EMAIL', 'PHONE'].map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setChannel(ch)}
                    className={`flex-1 py-2.5 rounded-full border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                      channel === ch
                        ? 'border-[#3668D6] bg-blue-50 text-[#1D56C7]'
                        : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    {ch === 'EMAIL' ? <Mail className="w-3.5 h-3.5" /> : <Phone className="w-3.5 h-3.5" />}
                    {ch}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-full bg-[#14D0B0] hover:bg-[#10B69A] text-white font-bold text-sm shadow-pill transition flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                SEND RESET OTP
              </button>
            </form>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              <FloatingInput
                label="6-Digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter 6-digit code"
                required
              />
              <div className="flex justify-end px-2 -mt-2">
                <button
                  type="button"
                  disabled={cooldown > 0 || loading}
                  onClick={handleRequestOtp}
                  className="text-xs font-semibold text-[#E5A93C] disabled:text-slate-400"
                >
                  {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                </button>
              </div>
              <FloatingInput
                label="New Password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                required
              />
              {newPassword && (
                <div className="px-3 -mt-2">
                  <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div className={`h-full transition-all ${strength.color}`} style={{ width: `${(strength.score / 5) * 100}%` }} />
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">Strength: {strength.label}</p>
                </div>
              )}
              <FloatingInput
                label="Confirm New Password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                required
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-full bg-[#14D0B0] hover:bg-[#10B69A] text-white font-bold text-sm shadow-pill transition flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                UPDATE PASSWORD
              </button>
            </form>
          )}

          <p className="text-center text-xs text-slate-500 mt-6">
            Remembered your password?{' '}
            <Link to="/login" className="text-[#E5A93C] font-semibold hover:underline">
              Back to Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

