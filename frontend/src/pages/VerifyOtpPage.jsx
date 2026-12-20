import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Mail, Phone, Loader2, AlertTriangle } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { FloatingInput } from '../components/common/FloatingInput';
import { authApi } from '../api/authApi';
import { getApiError } from '../api/client';
import { useToast } from '../context/ToastContext';

export function VerifyOtpPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const state = location.state || {};

  const [email, setEmail] = useState(state.email || '');
  const [phone, setPhone] = useState(state.phone || '');
  const [emailOtp, setEmailOtp] = useState('');
  const [phoneOtp, setPhoneOtp] = useState('');
  const [emailVerified, setEmailVerified] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [emailInfo, setEmailInfo] = useState(state.emailOtp || null);
  const [phoneInfo, setPhoneInfo] = useState(state.phoneOtp || null);
  const [emailCd, setEmailCd] = useState(state.emailOtp?.resendCooldownSeconds || 0);
  const [phoneCd, setPhoneCd] = useState(state.phoneOtp?.resendCooldownSeconds || 0);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const t = setInterval(() => {
      setEmailCd((v) => (v > 0 ? v - 1 : 0));
      setPhoneCd((v) => (v > 0 ? v - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const verify = async (channel) => {
    const target = channel === 'EMAIL' ? email.trim() : phone.trim();
    const otp = channel === 'EMAIL' ? emailOtp.trim() : phoneOtp.trim();
    if (!target || !/^\d{6}$/.test(otp)) {
      setError(`Enter a valid ${channel.toLowerCase()} target and 6-digit OTP.`);
      return;
    }
    setBusy(channel);
    setError('');
    try {
      const res = await authApi.verifyOtp({
        target,
        channel,
        purpose: 'REGISTRATION',
        otp,
      });
      setEmailVerified(res.data.emailVerified);
      setPhoneVerified(res.data.phoneVerified);
      toast.success(res.data.message);
      if (res.data.accountActivated) {
        setTimeout(() => navigate('/login'), 1200);
      }
    } catch (err) {
      setError(getApiError(err, 'OTP verification failed'));
    } finally {
      setBusy('');
    }
  };

  const resend = async (channel) => {
    const target = channel === 'EMAIL' ? email.trim() : phone.trim();
    if (!target) {
      setError(`Enter your ${channel.toLowerCase()} first.`);
      return;
    }
    setBusy(`resend-${channel}`);
    setError('');
    try {
      const res = await authApi.resendOtp({
        target,
        channel,
        purpose: 'REGISTRATION',
      });
      if (channel === 'EMAIL') {
        setEmailInfo(res.data);
        setEmailCd(res.data.resendCooldownSeconds || 60);
      } else {
        setPhoneInfo(res.data);
        setPhoneCd(res.data.resendCooldownSeconds || 60);
      }
      if (res.data.deliveryStatus === 'SENT') {
        toast.success(`New ${channel.toLowerCase()} OTP sent.`);
      } else {
        toast.warning(res.data.deliveryMessage);
      }
    } catch (err) {
      setError(getApiError(err, 'Could not resend OTP'));
    } finally {
      setBusy('');
    }
  };

  const renderDeliveryNotice = (info) => {
    if (!info || info.deliveryStatus === 'SENT') return null;
    return (
      <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] leading-snug mb-2">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-500" />
        <span>
          <strong>{info.deliveryStatus}:</strong> {info.deliveryMessage}
        </span>
      </div>
    );
  };

  return (
    <div className="min-h-screen splash-gradient flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[460px] bg-white rounded-[32px] shadow-2xl overflow-hidden">
        <div className="auth-header-bg h-28 relative flex items-end justify-center">
          <div className="absolute -bottom-1 left-0 right-0 h-12 bg-white rounded-t-[48%]" />
          <div className="relative z-10 -mb-5">
            <BrandLogo size={72} className="shadow-card border-4 border-white" />
          </div>
        </div>

        <div className="px-7 pt-8 pb-8 space-y-5">
          <div className="text-center">
            <h1 className="text-xl font-bold text-slate-900">Verify Email &amp; Phone</h1>
            <p className="text-xs text-slate-500 mt-1">
              Both 6-digit OTPs expire in 5 minutes and are required to activate your account.
            </p>
          </div>

          {error && (
            <div className="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          {/* Email OTP Section */}
          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <Mail className="w-4 h-4 text-[#3668D6]" />
                Email Verification
              </div>
              {emailVerified && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                  <CheckCircle2 className="w-4 h-4" /> Verified
                </span>
              )}
            </div>
            {!emailVerified && (
              <>
                {renderDeliveryNotice(emailInfo)}
                <FloatingInput label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                <div className="flex gap-2">
                  <FloatingInput
                    label="6-Digit OTP"
                    value={emailOtp}
                    onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                  />
                  <button
                    type="button"
                    onClick={() => verify('EMAIL')}
                    disabled={busy === 'EMAIL'}
                    className="px-5 rounded-full bg-[#14D0B0] hover:bg-[#10B69A] text-white text-xs font-bold shrink-0 disabled:opacity-60 flex items-center gap-1"
                  >
                    {busy === 'EMAIL' && <Loader2 className="w-3 h-3 animate-spin" />}
                    Verify
                  </button>
                </div>
                <button
                  type="button"
                  disabled={emailCd > 0 || busy === 'resend-EMAIL'}
                  onClick={() => resend('EMAIL')}
                  className="text-xs font-semibold text-[#E5A93C] disabled:text-slate-400"
                >
                  {emailCd > 0 ? `Resend email OTP in ${emailCd}s` : 'Resend email OTP'}
                </button>
              </>
            )}
          </div>

          {/* Phone OTP Section */}
          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <Phone className="w-4 h-4 text-[#18B872]" />
                Phone Verification
              </div>
              {phoneVerified && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                  <CheckCircle2 className="w-4 h-4" /> Verified
                </span>
              )}
            </div>
            {!phoneVerified && (
              <>
                {renderDeliveryNotice(phoneInfo)}
                <FloatingInput label="Mobile Number" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+919876543210" />
                <div className="flex gap-2">
                  <FloatingInput
                    label="6-Digit OTP"
                    value={phoneOtp}
                    onChange={(e) => setPhoneOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                  />
                  <button
                    type="button"
                    onClick={() => verify('PHONE')}
                    disabled={busy === 'PHONE'}
                    className="px-5 rounded-full bg-[#14D0B0] hover:bg-[#10B69A] text-white text-xs font-bold shrink-0 disabled:opacity-60 flex items-center gap-1"
                  >
                    {busy === 'PHONE' && <Loader2 className="w-3 h-3 animate-spin" />}
                    Verify
                  </button>
                </div>
                <button
                  type="button"
                  disabled={phoneCd > 0 || busy === 'resend-PHONE'}
                  onClick={() => resend('PHONE')}
                  className="text-xs font-semibold text-[#E5A93C] disabled:text-slate-400"
                >
                  {phoneCd > 0 ? `Resend SMS OTP in ${phoneCd}s` : 'Resend SMS OTP'}
                </button>
              </>
            )}
          </div>

          <p className="text-center text-xs text-slate-500">
            Already verified?{' '}
            <Link to="/login" className="text-[#E5A93C] font-semibold hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

