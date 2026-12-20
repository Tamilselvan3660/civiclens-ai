import React, { useState } from 'react';
import { CheckCircle2, Mail, Phone, Shield, Loader2 } from 'lucide-react';
import { AppShell } from '../components/common/AppShell';
import { FloatingInput } from '../components/common/FloatingInput';
import { authApi } from '../api/authApi';
import { getApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function ProfilePage() {
  const { user, updateUserState } = useAuth();
  const toast = useToast();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [address, setAddress] = useState(user?.address || '');
  const [saving, setSaving] = useState(false);

  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [changingPwd, setChangingPwd] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authApi.updateProfile({ fullName, address });
      if (res?.success) {
        updateUserState(res.data);
        toast.success('Profile updated!');
      }
    } catch (err) {
      toast.error(getApiError(err, 'Failed to update profile'));
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    setChangingPwd(true);
    try {
      await authApi.changePassword(pwdForm);
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated successfully!');
    } catch (err) {
      toast.error(getApiError(err, 'Could not change password'));
    } finally {
      setChangingPwd(false);
    }
  };

  return (
    <AppShell
      title="Profile Management"
      subtitle="Manage your CivicLens AI account details and security settings."
      maxWidth="max-w-3xl"
    >
      <div className="space-y-6">
        {/* Account Overview */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-soft">
          <div className="flex flex-wrap items-center gap-4 mb-6 pb-5 border-b border-slate-100">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#3668D6] to-[#14D0B0] text-white text-2xl font-extrabold flex items-center justify-center shadow-md">
              {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{user?.fullName}</h2>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1D56C7] text-[11px] font-bold">
                  <Shield className="w-3 h-3" /> {user?.role}
                </span>
                {user?.departmentName && (
                  <span className="text-xs text-slate-500">{user.departmentName}</span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <Mail className="w-4 h-4 text-[#3668D6] shrink-0" />
                <span className="text-xs text-slate-700 truncate">{user?.email}</span>
              </div>
              {user?.emailVerified && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <Phone className="w-4 h-4 text-[#18B872] shrink-0" />
                <span className="text-xs text-slate-700 truncate">{user?.phone}</span>
              </div>
              {user?.phoneVerified && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <FloatingInput label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            <FloatingInput label="Address / Ward" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Enter your street address or ward" />
            <button
              type="submit"
              disabled={saving}
              className="px-7 py-3 rounded-full bg-[#14D0B0] hover:bg-[#10B69A] text-white text-sm font-bold shadow-pill transition inline-flex items-center gap-2 disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Changes
            </button>
          </form>
        </div>

        {/* Change Password */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-soft">
          <h3 className="text-base font-bold text-slate-900 mb-4">Change Password</h3>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <FloatingInput
              label="Current Password"
              type="password"
              value={pwdForm.currentPassword}
              onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
              required
            />
            <FloatingInput
              label="New Password"
              type="password"
              value={pwdForm.newPassword}
              onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
              required
            />
            <FloatingInput
              label="Confirm New Password"
              type="password"
              value={pwdForm.confirmPassword}
              onChange={(e) => setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))}
              required
            />
            <button
              type="submit"
              disabled={changingPwd}
              className="px-7 py-3 rounded-full bg-[#3668D6] hover:bg-[#1D56C7] text-white text-sm font-bold transition inline-flex items-center gap-2 disabled:opacity-60"
            >
              {changingPwd && <Loader2 className="w-4 h-4 animate-spin" />}
              Update Password
            </button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}

