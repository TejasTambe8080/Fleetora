import React, { useState } from 'react';
import { nodeApi } from '../services/api';
import { ArrowLeft, Lock, Mail, User, Phone, Building2, ShieldCheck, Truck, KeyRound } from 'lucide-react';

export default function AuthPage({ initialMode = 'login', onAuthSuccess, onBack }) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'register' | 'forgot' | 'reset'
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'owner',
    phone: '+91 98220 11223',
    companyName: 'Fleetora Logistics Pvt. Ltd.',
    licenseNumber: 'MH14-2023004511',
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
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

      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload = mode === 'login'
        ? { email: form.email, password: form.password }
        : {
            name: form.name,
            email: form.email,
            password: form.password,
            role: form.role,
            phone: form.phone,
            companyName: form.companyName,
            licenseNumber: form.licenseNumber
          };
      const { data } = await nodeApi.post(endpoint, payload);
      localStorage.setItem('fleetora_token', data.token);
      localStorage.setItem('fleetora_user', JSON.stringify(data));
      onAuthSuccess(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Request failed. Check server & MongoDB connection.');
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
            <ArrowLeft size={14} /> Back to Fleetora Home
          </button>
          <div className="flex items-center gap-2.5">
            <div className="bg-blue-600 p-2 rounded-lg">
              <Truck size={18} />
            </div>
            <div>
              <h1 className="text-xl font-extrabold">Fleetora Portal</h1>
              <p className="text-xs text-slate-400">Business Owner & Driver Account Access</p>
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
                Create Account
              </button>
            </div>
          )}

          {mode === 'login' && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
              <p className="text-[11px] font-bold text-slate-600">Demo Accounts (Seeded)</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => fillDemo('owner')}
                  className="py-1.5 px-2.5 rounded-lg bg-white border border-slate-300 font-semibold text-slate-800 hover:border-blue-500 hover:text-blue-700 transition"
                >
                  Fill Owner Login
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('driver')}
                  className="py-1.5 px-2.5 rounded-lg bg-white border border-slate-300 font-semibold text-slate-800 hover:border-emerald-500 hover:text-emerald-700 transition"
                >
                  Fill Driver Login
                </button>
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
                <div>
                  <label className="text-xs font-bold text-slate-600">Account Role</label>
                  <div className="grid grid-cols-2 gap-2 mt-1">
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, role: 'owner' })}
                      className={`p-2.5 rounded-lg border text-xs font-bold ${
                        form.role === 'owner'
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      Business Owner
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, role: 'driver' })}
                      className={`p-2.5 rounded-lg border text-xs font-bold ${
                        form.role === 'driver'
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      Fleet Driver
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <User size={16} className="absolute left-3 top-3 text-slate-400" />
                  <input
                    required
                    placeholder="Full Name"
                    className="w-full border pl-9 pr-3 py-2.5 rounded-lg"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>

                <div className="relative">
                  <Phone size={16} className="absolute left-3 top-3 text-slate-400" />
                  <input
                    required
                    placeholder="Mobile Number"
                    className="w-full border pl-9 pr-3 py-2.5 rounded-lg"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>

                {form.role === 'owner' ? (
                  <div className="relative">
                    <Building2 size={16} className="absolute left-3 top-3 text-slate-400" />
                    <input
                      placeholder="Transport / Enterprise Name"
                      className="w-full border pl-9 pr-3 py-2.5 rounded-lg"
                      value={form.companyName}
                      onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                    />
                  </div>
                ) : (
                  <div className="relative">
                    <ShieldCheck size={16} className="absolute left-3 top-3 text-slate-400" />
                    <input
                      placeholder="Heavy Vehicle License No."
                      className="w-full border pl-9 pr-3 py-2.5 rounded-lg"
                      value={form.licenseNumber}
                      onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
                    />
                  </div>
                )}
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

            {mode === 'reset' && (
              <>
                <div className="relative">
                  <KeyRound size={16} className="absolute left-3 top-3 text-slate-400" />
                  <input
                    required
                    placeholder="6-Digit OTP from Email"
                    className="w-full border pl-9 pr-3 py-2.5 rounded-lg"
                    value={form.otp}
                    onChange={(e) => setForm({ ...form, otp: e.target.value })}
                  />
                </div>
                <div className="relative">
                  <Lock size={16} className="absolute left-3 top-3 text-slate-400" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="New Password (min 6 chars)"
                    className="w-full border pl-9 pr-3 py-2.5 rounded-lg"
                    value={form.newPassword}
                    onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                  />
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
                  ? 'Sign In to Fleetora'
                  : mode === 'register'
                    ? 'Register & Send Verification Email'
                    : mode === 'forgot'
                      ? 'Send Password Reset OTP'
                      : 'Verify OTP & Reset Password'}
            </button>

            <div className="text-center text-xs pt-1">
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => { setMode('forgot'); setError(''); setNotice(''); }}
                  className="text-blue-600 hover:underline font-semibold"
                >
                  Forgot Password? Reset with Email OTP
                </button>
              )}
              {(mode === 'forgot' || mode === 'reset') && (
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
