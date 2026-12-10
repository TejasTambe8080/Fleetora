import React, { useState, useEffect } from 'react';
import { nodeApi } from '../services/api';
import { Settings, User, Lock, KeyRound, CheckCircle2, AlertCircle, Building2, ImagePlus } from 'lucide-react';

export default function SettingsPage({ user, onUserUpdated }) {
  const [profile, setProfile] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    companyName: user?.companyName || '',
    businessAddress: user?.businessAddress || '',
    businessPhone: user?.businessPhone || '',
    businessGstin: user?.businessGstin || '',
    businessLogo: user?.businessLogo || '',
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

  useEffect(() => {
    nodeApi.get('/auth/settings').then((res) => {
      setPrefs((p) => ({ ...p, ...res.data }));
    }).catch(() => {});
  }, []);

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 180;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        setProfile((p) => ({ ...p, businessLogo: canvas.toDataURL('image/png') }));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const { data } = await nodeApi.put('/auth/profile', profile);
      const updatedUser = { ...user, ...data };
      localStorage.setItem('fleetora_user', JSON.stringify(updatedUser));
      if (onUserUpdated) onUserUpdated(updatedUser);
      setFeedback({ type: 'success', text: 'Profile & Business Invoice Branding saved.' });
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

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 sm:p-6 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Settings size={19} className="text-blue-600" /> Account, Business &amp; Invoice Settings
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your {user.role === 'owner' ? 'business logo, invoice header details, GST defaults, and AI keys' : 'driver profile, license, and password'}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            ✅ Email Verified
          </span>
          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold uppercase">
            {user.role}
          </span>
        </div>
      </div>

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
        {/* Profile & Business Logo Form */}
        <form onSubmit={saveProfile} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4 text-sm">
          <h3 className="font-bold text-slate-900 flex items-center gap-2">
            {user.role === 'owner' ? <Building2 size={16} className="text-blue-600" /> : <User size={16} className="text-blue-600" />}
            {user.role === 'owner' ? 'Owner & Business Details (Shown on Bills)' : 'Driver Profile Details'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500">Full Name</label>
              <input required className="border rounded-lg p-2.5 w-full mt-1" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500">Phone Number</label>
              <input required className="border rounded-lg p-2.5 w-full mt-1" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
            </div>
          </div>

          {user.role === 'owner' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-500">Business Name (On Invoice)</label>
                  <input required className="border rounded-lg p-2.5 w-full mt-1" value={profile.companyName} onChange={(e) => setProfile({ ...profile, companyName: e.target.value })} />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500">Business GSTIN</label>
                  <input placeholder="27AABCF1429B1Z5" className="border rounded-lg p-2.5 w-full mt-1" value={profile.businessGstin} onChange={(e) => setProfile({ ...profile, businessGstin: e.target.value })} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-500">Business Phone (On Invoice)</label>
                  <input className="border rounded-lg p-2.5 w-full mt-1" value={profile.businessPhone} onChange={(e) => setProfile({ ...profile, businessPhone: e.target.value })} />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500">Business Address</label>
                  <input className="border rounded-lg p-2.5 w-full mt-1" value={profile.businessAddress} onChange={(e) => setProfile({ ...profile, businessAddress: e.target.value })} />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {profile.businessLogo ? (
                    <img src={profile.businessLogo} alt="Business Logo" className="w-12 h-12 rounded-lg object-contain bg-white border p-1" />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-slate-200 flex items-center justify-center text-slate-500">
                      <ImagePlus size={18} />
                    </div>
                  )}
                  <div className="text-xs">
                    <p className="font-bold text-slate-800">Business Logo (Printed on PDF Bills)</p>
                    <p className="text-slate-500">PNG or JPG logo</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <label className="px-3 py-1.5 bg-white border rounded-lg text-xs font-bold text-blue-700 cursor-pointer hover:bg-blue-50">
                    Upload Logo
                    <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                  </label>
                  {profile.businessLogo && (
                    <button type="button" onClick={() => setProfile({ ...profile, businessLogo: '' })} className="px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-lg">
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div>
              <label className="text-xs font-semibold text-slate-500">Heavy Vehicle License Number</label>
              <input className="border rounded-lg p-2.5 w-full mt-1" value={profile.licenseNumber} onChange={(e) => setProfile({ ...profile, licenseNumber: e.target.value })} />
            </div>
          )}

          <button className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs transition">
            Save Profile &amp; Branding
          </button>
        </form>

        {/* Password Form */}
        <form onSubmit={changePassword} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4 text-sm h-fit">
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

      {/* Operational & AI Preferences */}
      <form onSubmit={savePreferences} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4 text-sm">
        <div className="flex flex-wrap justify-between items-center gap-2 border-b pb-3">
          <h3 className="font-bold text-slate-900 flex items-center gap-2">
            <KeyRound size={16} className="text-blue-600" /> Default Rates &amp; Integrations
          </h3>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className={`px-2.5 py-0.5 rounded-full font-semibold ${prefs.geminiConfigured ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600'}`}>
              Gemini AI: {prefs.geminiConfigured ? `Active (${prefs.geminiKeyMasked})` : 'Optional'}
            </span>
            {user.role === 'owner' && (
              <span className={`px-2.5 py-0.5 rounded-full font-semibold ${prefs.smtpConfigured ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                Gmail SMTP: {prefs.smtpConfigured ? 'Connected' : 'Demo Mode'}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-500">Default GST Rate (%)</label>
            <input type="number" min="0" max="28" className="border rounded-lg p-2.5 w-full mt-1" value={prefs.defaultGstPercent} onChange={(e) => setPrefs({ ...prefs, defaultGstPercent: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500">Diesel Price (₹/L)</label>
            <input type="number" min="10" className="border rounded-lg p-2.5 w-full mt-1" value={prefs.dieselPriceInr} onChange={(e) => setPrefs({ ...prefs, dieselPriceInr: e.target.value })} />
          </div>
          {user.role === 'owner' && (
            <div>
              <label className="text-xs font-semibold text-slate-500">Gemini API Key (Optional)</label>
              <input
                type="password"
                placeholder={prefs.geminiConfigured ? `Saved (${prefs.geminiKeyMasked}) — enter to replace` : 'Optional Gemini key'}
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
            <button type="button" onClick={testGemini} disabled={testingGemini} className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-semibold text-xs transition">
              {testingGemini ? 'Testing Gemini...' : 'Test Gemini API Key'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
