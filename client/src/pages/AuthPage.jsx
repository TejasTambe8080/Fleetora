import React, { useState } from 'react';
import { nodeApi } from '../services/api';
import { ArrowLeft, Lock, Mail, User, Phone, Building2, Truck, KeyRound, CheckCircle2 } from 'lucide-react';

export default function AuthPage({ initialMode = 'login', onAuthSuccess, onBack }) {
  // 'login' | 'register' | 'verify' | 'forgot' | 'reset'
  const [mode, setMode] = useState(initialMode);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '+91 98220 11223',
    companyName: 'Fleetora Logistics Pvt. Ltd.',
    businessAddress: 'Pune-Nashik Highway, Pimpri, Pune',
    businessGstin: '',
    otp: '',
    newPassword: ''
  });

  const fillDemo = (role) => {
    setMode('login');
    setError('');
    setNotice('');
    setForm((prev) => ({
      ...prev,
      email: role === 'owner' ? 'owner@fleetora.demo' : 'driver@fleetora.demo',
      password: 'Fleetora2026!'
    }));
  };

  const handleResendVerification = async () => {
    setError('');
    setNotice('');
    try {
      const { data } = await nodeApi.post('/auth/resend-verification', { email: form.email });
      setNotice(data.message);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not resend verification code.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      if (mode === 'register') {
        const { data } = await nodeApi.post('/auth/register', {
          name: form.name,
          email: form.email,
          password: form.password,
          phone: form.phone,
          companyName: form.companyName,
          businessAddress: form.businessAddress,
          businessGstin: form.businessGstin
        });
        setNotice(data.message || 'Verification code sent to your email.');
        setMode('verify');
        return;
      }

      if (mode === 'verify') {
        const { data } = await nodeApi.post('/auth/verify-email', {
          email: form.email,
          otp: form.otp
        });
        localStorage.setItem('fleetora_token', data.token);
        localStorage.setItem('fleetora_user', JSON.stringify(data));
        onAuthSuccess(data);
        return;
      }

      if (mode === 'forgot') {
        const { data } = await nodeApi.post('/auth/forgot-password', { email: form.email });
        setNotice(data.message);
        setMode('reset');
        return;
      }

      if (mode === 'reset') {
        const { data } = await nodeApi.post('/auth/reset-password', {
          email: form.email,
          otp: form.otp,
          newPassword: form.newPassword
        });
        setNotice(data.message);
        setForm((f) => ({ ...f, password: '', otp: '', newPassword: '' }));
        setMode('login');
        return;
      }

      // Login
      const { data } = await nodeApi.post('/auth/login', {
        email: form.email,
        password: form.password
      });
      localStorage.setItem('fleetora_token', data.token);
      localStorage.setItem('fleetora_user', JSON.stringify(data));
      onAuthSuccess(data);
    } catch (err) {
      if (err.response?.status === 403 && err.response?.data?.requiresVerification) {
        setError('');
        setNotice('Please verify your email address with the 6-digit code sent to your inbox before signing in.');
        setMode('verify');
      } else {
        setError(err.response?.data?.error || 'Request failed. Check server & MongoDB connection.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white p-6">
          <button
            type="button"
            onClick={onBack}
            className="text-xs text-slate-400 hover:text-white flex items-center gap-1 mb-4"
          >
            <ArrowLeft size={14} /> Back to Home
          </button>
          <div className="flex items-center gap-2.5">
            <div className="bg-blue-600 p-2 rounded-lg">
              <Truck size={18} />
            </div>
            <div>
              <h1 className="text-xl font-extrabold">Fleetora Portal 🚛</h1>
              <p className="text-xs text-slate-400">Business Owner &amp; Invited Driver Sign In</p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {(mode === 'login' || mode === 'register') && (
            <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); setNotice(''); }}
                className={`py-2 rounded-lg transition ${mode === 'login' ? 'bg-white shadow text-blue-700' : 'text-slate-500'}`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setMode('register'); setError(''); setNotice(''); }}
                className={`py-2 rounded-lg transition ${mode === 'register' ? 'bg-white shadow text-blue-700' : 'text-slate-500'}`}
              >
                Register Business
              </button>
            </div>
          )}

          {mode === 'login' && (
            <div className="space-y-2.5">
              <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 text-[11px] text-blue-900">
                <b>Drivers:</b> Driver accounts are created by your Business Owner. Sign in directly with the email and password sent to you!
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                <p className="text-[11px] font-bold text-slate-600">Demo Accounts (Seeded)</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => fillDemo('owner')}
                    className="py-1.5 px-2.5 rounded-lg bg-white border border-slate-300 font-semibold text-slate-800 hover:border-blue-500 hover:text-blue-700 transition"
                  >
                    Demo Owner
                  </button>
                  <button
                    type="button"
                    onClick={() => fillDemo('driver')}
                    className="py-1.5 px-2.5 rounded-lg bg-white border border-slate-300 font-semibold text-slate-800 hover:border-emerald-500 hover:text-emerald-700 transition"
                  >
                    Demo Driver
                  </button>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}
          {notice && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
              {notice}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
            {mode === 'register' && (
              <>
                <div className="p-2.5 rounded-lg bg-slate-50 border text-xs text-slate-600">
                  Register your <b>Business Owner</b> account. After signup, verify your email OTP to enter your dashboard.
                </div>

                <div className="relative">
                  <User size={16} className="absolute left-3 top-3 text-slate-400" />
                  <input required placeholder="Owner Full Name" className="w-full border pl-9 pr-3 py-2.5 rounded-lg" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>

                <div className="relative">
                  <Phone size={16} className="absolute left-3 top-3 text-slate-400" />
                  <input required placeholder="Mobile Number" className="w-full border pl-9 pr-3 py-2.5 rounded-lg" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>

                <div className="relative">
                  <Building2 size={16} className="absolute left-3 top-3 text-slate-400" />
                  <input required placeholder="Business / Transport Company Name" className="w-full border pl-9 pr-3 py-2.5 rounded-lg" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
                </div>

                <input placeholder="Business Address (for PDF Bills)" className="w-full border px-3 py-2.5 rounded-lg" value={form.businessAddress} onChange={(e) => setForm({ ...form, businessAddress: e.target.value })} />
              </>
            )}

            <div className="relative">
              <Mail size={16} className="absolute left-3 top-3 text-slate-400" />
              <input
                type="email"
                required
                placeholder="Email Address"
                className="w-full border pl-9 pr-3 py-2.5 rounded-lg"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            {(mode === 'login' || mode === 'register') && (
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-3 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Password (min 6 chars)"
                  className="w-full border pl-9 pr-3 py-2.5 rounded-lg"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
            )}

            {mode === 'verify' && (
              <div className="space-y-3">
                <div className="relative">
                  <CheckCircle2 size={16} className="absolute left-3 top-3 text-emerald-600" />
                  <input
                    required
                    placeholder="Enter 6-Digit Email OTP"
                    className="w-full border pl-9 pr-3 py-2.5 rounded-lg font-mono tracking-widest"
                    value={form.otp}
                    onChange={(e) => setForm({ ...form, otp: e.target.value })}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleResendVerification}
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  Didn&apos;t get the code? Resend Verification OTP
                </button>
              </div>
            )}

            {mode === 'reset' && (
              <>
                <div className="relative">
                  <KeyRound size={16} className="absolute left-3 top-3 text-slate-400" />
                  <input required placeholder="6-Digit OTP from Email" className="w-full border pl-9 pr-3 py-2.5 rounded-lg" value={form.otp} onChange={(e) => setForm({ ...form, otp: e.target.value })} />
                </div>
                <div className="relative">
                  <Lock size={16} className="absolute left-3 top-3 text-slate-400" />
                  <input type="password" required minLength={6} placeholder="New Password (min 6 chars)" className="w-full border pl-9 pr-3 py-2.5 rounded-lg" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />
                </div>
              </>
            )}

            <button
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold shadow-sm transition"
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : mode === 'register'
                    ? 'Register & Send Email OTP'
                    : mode === 'verify'
                      ? 'Verify Email & Enter Dashboard'
                      : mode === 'forgot'
                        ? 'Send Reset OTP'
                        : 'Verify OTP & Reset Password'}
            </button>

            <div className="text-center text-xs pt-1 space-x-3">
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => { setMode('forgot'); setError(''); setNotice(''); }}
                  className="text-blue-600 hover:underline font-semibold"
                >
                  Forgot Password?
                </button>
              )}
              {(mode === 'forgot' || mode === 'reset' || mode === 'verify') && (
                <button
                  type="button"
                  onClick={() => { setMode('login'); setError(''); setNotice(''); }}
                  className="text-slate-600 hover:underline font-semibold"
                >
                  Back to Sign In
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
