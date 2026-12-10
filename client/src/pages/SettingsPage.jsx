import React, { useState, useEffect } from 'react';
import { nodeApi } from '../services/api';
import { Settings, User, Lock, KeyRound, CheckCircle2, AlertCircle } from 'lucide-react';

export default function SettingsPage({ user, onUserUpdated }) {
  const [profile, setProfile] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    companyName: user?.companyName || '',
    licenseNumber: user?.licenseNumber || ''
  });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [prefs, setPrefs] = useState({
    defaultGstPercent: 18,
    dieselPriceInr: 92,
    geminiApiKey: '',
    geminiConfigured: false,
    geminiKeyMasked: '',
    smtpConfigured: false,
    orsConfigured: false
  });
  const [feedback, setFeedback] = useState(null);
  const [testingGemini, setTestingGemini] = useState(false);
  const [verifyOtp, setVerifyOtp] = useState('');
  const [verifyingEmail, setVerifyingEmail] = useState(false);

  useEffect(() => {
    nodeApi.get('/auth/settings').then((res) => {
      setPrefs((p) => ({ ...p, ...res.data }));
    }).catch(() => {});
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const { data } = await nodeApi.put('/auth/profile', profile);
      const updatedUser = { ...user, ...data };
      localStorage.setItem('fleetora_user', JSON.stringify(updatedUser));
      if (onUserUpdated) onUserUpdated(updatedUser);
      setFeedback({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to update profile.' });
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const { data } = await nodeApi.put('/auth/password', passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      setFeedback({ type: 'success', text: data.message });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to change password.' });
    }
  };

  const savePreferences = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const payload = {
        defaultGstPercent: Number(prefs.defaultGstPercent),
        dieselPriceInr: Number(prefs.dieselPriceInr)
      };
      if (user.role === 'owner' && prefs.geminiApiKey.trim() !== '') {
        payload.geminiApiKey = prefs.geminiApiKey.trim();
      }
      const { data } = await nodeApi.put('/auth/settings', payload);
      setPrefs((p) => ({
        ...p,
        geminiApiKey: '',
        geminiConfigured: data.geminiConfigured,
        geminiKeyMasked: data.geminiKeyMasked
      }));
      setFeedback({ type: 'success', text: 'Preferences & API configuration saved.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to save preferences.' });
    }
  };

  const testGemini = async () => {
    setTestingGemini(true);
    setFeedback(null);
    try {
      const { data } = await nodeApi.post('/auth/test-gemini', {
        geminiApiKey: prefs.geminiApiKey.trim() || undefined
      });
      setFeedback({ type: 'success', text: `Gemini Connected: ${data.reply}` });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Gemini connection failed.' });
    } finally {
      setTestingGemini(false);
    }
  };

  const handleVerifyEmail = async (e) => {
    e.preventDefault();
    setVerifyingEmail(true);
    setFeedback(null);
    try {
      const { data } = await nodeApi.post('/auth/verify-email', { email: user.email, otp: verifyOtp });
      const updated = { ...user, isEmailVerified: true };
      localStorage.setItem('fleetora_user', JSON.stringify(updated));
      if (onUserUpdated) onUserUpdated(updated);
      setVerifyOtp('');
      setFeedback({ type: 'success', text: data.message });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Verification failed.' });
    } finally {
      setVerifyingEmail(false);
    }
  };

  const handleResendCode = async () => {
    setFeedback(null);
    try {
      const { data } = await nodeApi.post('/auth/resend-verification');
      setFeedback({ type: 'success', text: data.message });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Could not resend code.' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Settings size={19} className="text-blue-600" /> Account & Integration Settings
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your {user.role === 'owner' ? 'Business Owner workspace, GST defaults, and API keys' : 'Driver profile, license details, and password'}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`px-3 py-1 rounded-full text-xs font-bold ${user.isEmailVerified ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
            {user.isEmailVerified ? 'Email Verified' : 'Email Not Verified'}
          </span>
          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold uppercase">
            {user.role} Account
          </span>
        </div>
      </div>

      {!user.isEmailVerified && (
        <form onSubmit={handleVerifyEmail} className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <p className="font-bold text-amber-900">Verify your email address ({user.email})</p>
            <p className="text-amber-700">Enter the 6-digit verification code sent to your Gmail inbox.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              required
              placeholder="6-digit OTP"
              className="border bg-white rounded-lg px-3 py-2 w-32"
              value={verifyOtp}
              onChange={(e) => setVerifyOtp(e.target.value)}
            />
            <button type="submit" disabled={verifyingEmail} className="px-4 py-2 bg-slate-900 text-white rounded-lg font-bold">
              {verifyingEmail ? 'Checking...' : 'Verify Email'}
            </button>
            <button type="button" onClick={handleResendCode} className="px-3 py-2 bg-white border rounded-lg font-semibold text-slate-700">
              Resend Code
            </button>
          </div>
        </form>
      )}

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Form */}
        <form onSubmit={saveProfile} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4 text-sm">
          <h3 className="font-bold text-slate-900 flex items-center gap-2">
            <User size={16} className="text-blue-600" /> Profile Information
          </h3>
          <div>
            <label className="text-xs font-semibold text-slate-500">Full Name</label>
            <input required className="border rounded-lg p-2.5 w-full mt-1" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500">Phone Number</label>
            <input required className="border rounded-lg p-2.5 w-full mt-1" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
          </div>
          {user.role === 'owner' ? (
            <div>
              <label className="text-xs font-semibold text-slate-500">Company / Transport Name</label>
              <input className="border rounded-lg p-2.5 w-full mt-1" value={profile.companyName} onChange={(e) => setProfile({ ...profile, companyName: e.target.value })} />
            </div>
          ) : (
            <div>
              <label className="text-xs font-semibold text-slate-500">Heavy Vehicle License Number</label>
              <input className="border rounded-lg p-2.5 w-full mt-1" value={profile.licenseNumber} onChange={(e) => setProfile({ ...profile, licenseNumber: e.target.value })} />
            </div>
          )}
          <button className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs transition">
            Save Profile Changes
          </button>
        </form>

        {/* Password Form */}
        <form onSubmit={changePassword} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4 text-sm">
          <h3 className="font-bold text-slate-900 flex items-center gap-2">
            <Lock size={16} className="text-blue-600" /> Change Password
          </h3>
          <div>
            <label className="text-xs font-semibold text-slate-500">Current Password</label>
            <input type="password" required className="border rounded-lg p-2.5 w-full mt-1" value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500">New Password (min 6 chars)</label>
            <input type="password" minLength={6} required className="border rounded-lg p-2.5 w-full mt-1" value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} />
          </div>
          <button className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold text-xs transition">
            Update Password
          </button>
        </form>
      </div>

      {/* Operational & AI Integration Preferences */}
      <form onSubmit={savePreferences} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4 text-sm">
        <div className="flex flex-wrap justify-between items-center gap-2 border-b pb-3">
          <h3 className="font-bold text-slate-900 flex items-center gap-2">
            <KeyRound size={16} className="text-blue-600" /> Operational Defaults & Optional AI Keys
          </h3>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className={`px-2.5 py-0.5 rounded-full font-semibold ${prefs.geminiConfigured ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600'}`}>
              Gemini AI: {prefs.geminiConfigured ? `Configured (${prefs.geminiKeyMasked})` : 'Optional (Local Rules Active)'}
            </span>
            {user.role === 'owner' && (
              <>
                <span className={`px-2.5 py-0.5 rounded-full font-semibold ${prefs.smtpConfigured ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                  SMTP Email: {prefs.smtpConfigured ? 'Live SMTP Ready' : 'Local Demo Preview'}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full font-semibold ${prefs.orsConfigured ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-blue-50 text-blue-700 border border-blue-200'}`}>
                  OSM Routing: {prefs.orsConfigured ? 'ORS HGV Key Active' : 'OSRM + Clearance Solver'}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-500">Default GST Rate (%)</label>
            <input type="number" min="0" max="28" className="border rounded-lg p-2.5 w-full mt-1" value={prefs.defaultGstPercent} onChange={(e) => setPrefs({ ...prefs, defaultGstPercent: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500">Diesel Price Benchmark (₹/L)</label>
            <input type="number" min="10" className="border rounded-lg p-2.5 w-full mt-1" value={prefs.dieselPriceInr} onChange={(e) => setPrefs({ ...prefs, dieselPriceInr: e.target.value })} />
          </div>
          {user.role === 'owner' && (
            <div>
              <label className="text-xs font-semibold text-slate-500">Gemini API Key (Optional)</label>
              <input
                type="password"
                placeholder={prefs.geminiConfigured ? `Saved (${prefs.geminiKeyMasked}) — enter to replace` : 'AIza... (Optional for CFO brief)'}
                className="border rounded-lg p-2.5 w-full mt-1"
                value={prefs.geminiApiKey}
                onChange={(e) => setPrefs({ ...prefs, geminiApiKey: e.target.value })}
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <button type="submit" className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs transition">
            Save Preferences
          </button>
          {user.role === 'owner' && (
            <button
              type="button"
              onClick={testGemini}
              disabled={testingGemini}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-semibold text-xs transition"
            >
              {testingGemini ? 'Testing Gemini...' : 'Test Gemini API Key'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
