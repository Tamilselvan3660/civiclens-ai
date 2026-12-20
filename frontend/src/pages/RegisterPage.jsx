import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Loader2 } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { FloatingInput } from '../components/common/FloatingInput';
import { authApi } from '../api/authApi';
import { getApiError } from '../api/client';
import { evaluatePasswordStrength } from '../utils/formatters';
import { useToast } from '../context/ToastContext';

/**
 * Sign Up screen matching Reference #1 (Left Panel)
 */
export function RegisterPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const pwdStrength = evaluatePasswordStrength(form.password);

  const handleChange = (field) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: val }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
    setServerError('');
  };

  const validate = () => {
    const next = {};
    if (form.fullName.trim().length < 2) next.fullName = 'Enter your full name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Enter a valid email address';
    if (!/^\+?[0-9]{10,15}$/.test(form.phone.replace(/[\s()-]/g, ''))) next.phone = 'Enter a valid 10-15 digit mobile number';
    if (!pwdStrength.valid) next.password = 'Use 8+ chars with upper, lower, digit, and symbol';
    if (form.confirmPassword !== form.password) next.confirmPassword = 'Passwords do not match';
    if (!form.acceptTerms) next.acceptTerms = 'Please accept the Terms and Conditions';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setServerError('');
    try {
      const res = await authApi.register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.replace(/[\s()-]/g, ''),
        password: form.password,
        confirmPassword: form.confirmPassword,
        acceptTerms: form.acceptTerms,
      });
      toast.success('Account created! Verify email and phone OTPs to activate.');
      navigate('/verify-otp', {
        state: {
          email: res.data.email,
          phone: res.data.phone,
          emailOtp: res.data.emailOtp,
          phoneOtp: res.data.phoneOtp,
        },
      });
    } catch (err) {
      setServerError(getApiError(err, 'Registration failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen splash-gradient flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[420px] bg-white rounded-[32px] shadow-2xl overflow-hidden">
        {/* Curved royal blue header + overlapping white circular emblem */}
        <div className="auth-header-bg h-36 relative flex items-end justify-center">
          <div className="absolute -bottom-1 left-0 right-0 h-14 bg-white rounded-t-[48%]" />
          <div className="relative z-10 -mb-6">
            <BrandLogo size={82} className="shadow-card border-4 border-white" />
          </div>
        </div>

        <div className="px-7 pt-9 pb-8">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-slate-900">Sign Up</h1>
            <p className="text-xs text-slate-400 mt-1">Register yourself on CivicLens AI</p>
          </div>

          {serverError && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <FloatingInput
              label="Full Name"
              name="fullName"
              value={form.fullName}
              onChange={handleChange('fullName')}
              placeholder="Enter your full name"
              error={errors.fullName}
              required
            />
            <FloatingInput
              label="Email"
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange('email')}
              placeholder="Enter your email"
              autoComplete="email"
              error={errors.email}
              required
            />
            <FloatingInput
              label="Mobile Number"
              type="tel"
              name="phone"
              value={form.phone}
              onChange={handleChange('phone')}
              placeholder="+919876543210"
              autoComplete="tel"
              error={errors.phone}
              required
            />
            <div>
              <FloatingInput
                label="Password"
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange('password')}
                placeholder="Enter your password"
                autoComplete="new-password"
                error={errors.password}
                required
              />
              {form.password && (
                <div className="mt-2 px-3">
                  <div className="flex items-center justify-between text-[10px] mb-1">
                    <span className="text-slate-500">Password strength</span>
                    <span className="font-semibold text-slate-700">{pwdStrength.label}</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${pwdStrength.color}`}
                      style={{ width: `${(pwdStrength.score / 5) * 100}%` }}
                    />
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px]">
                    {[
                      ['length', '8+ chars'],
                      ['upper', 'A-Z'],
                      ['lower', 'a-z'],
                      ['digit', '0-9'],
                      ['special', 'Symbol'],
                    ].map(([k, txt]) => (
                      <span key={k} className={`inline-flex items-center gap-0.5 ${pwdStrength.checks[k] ? 'text-emerald-600' : 'text-slate-400'}`}>
                        <Check className="w-2.5 h-2.5" /> {txt}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <FloatingInput
              label="Confirm password"
              type="password"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={handleChange('confirmPassword')}
              placeholder="Confirm password"
              autoComplete="new-password"
              error={errors.confirmPassword}
              required
            />

            <div>
              <label className="flex items-center gap-2 text-xs text-slate-500 cursor-pointer select-none px-1">
                <input
                  type="checkbox"
                  checked={form.acceptTerms}
                  onChange={handleChange('acceptTerms')}
                  className="w-4 h-4 rounded border-slate-300 text-[#14D0B0] focus:ring-[#14D0B0]"
                />
                <span>
                  I agree with{' '}
                  <Link to="/about" className="text-[#E5A93C] font-semibold hover:underline">
                    Terms and Conditions
                  </Link>
                </span>
              </label>
              {errors.acceptTerms && <p className="text-[11px] text-rose-500 mt-1 ml-1">{errors.acceptTerms}</p>}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-full bg-[#14D0B0] hover:bg-[#10B69A] text-white font-bold text-sm tracking-wide shadow-pill transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? 'CREATING ACCOUNT...' : 'SIGN UP'}
            </button>
          </form>

          <p className="text-center text-xs text-slate-500 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-[#E5A93C] font-semibold hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

