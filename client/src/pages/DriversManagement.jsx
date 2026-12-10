import React, { useState, useEffect } from 'react';
import { nodeApi } from '../services/api';
import { Users, UserPlus, Edit3, Trash2, Mail, Phone, ShieldCheck, AlertCircle, CheckCircle2 } from 'lucide-react';

const EMPTY_FORM = {
  name: '',
  email: '',
  phone: '',
  licenseNumber: '',
  password: ''
};

export default function DriversManagement() {
  const [drivers, setDrivers] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const loadDrivers = async () => {
    try {
      setError('');
      const { data } = await nodeApi.get('/drivers');
      setDrivers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load drivers.');
    }
  };

  useEffect(() => {
    loadDrivers();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSaving(true);
    try {
      if (editingId) {
        await nodeApi.put(`/drivers/${editingId}`, {
          name: form.name,
          phone: form.phone,
          licenseNumber: form.licenseNumber,
          ...(form.password ? { password: form.password } : {})
        });
        setNotice('Driver details updated.');
        setEditingId(null);
      } else {
        const { data } = await nodeApi.post('/drivers', form);
        setNotice(data.message || 'Driver created and invited.');
      }
      setForm(EMPTY_FORM);
      loadDrivers();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save driver.');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (d) => {
    setEditingId(d._id);
    setError('');
    setNotice('');
    setForm({
      name: d.name || '',
      email: d.email || '',
      phone: d.phone || '',
      licenseNumber: d.licenseNumber || '',
      password: ''
    });
  };

  const handleResendInvite = async (d) => {
    setError('');
    setNotice('');
    try {
      const { data } = await nodeApi.post(`/drivers/${d._id}/resend-invite`);
      setNotice(data.message);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send driver invite email.');
    }
  };

  const handleDelete = async (id) => {
    setError('');
    setNotice('');
    try {
      await nodeApi.delete(`/drivers/${id}`);
      setNotice('Driver removed from your business.');
      loadDrivers();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete driver.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 sm:p-6 rounded-xl border border-slate-200 shadow-xs">
        <h2 className="text-base sm:text-lg font-bold mb-1 flex items-center gap-2 text-slate-900">
          <UserPlus size={18} className="text-blue-600" /> {editingId ? 'Edit Driver Account' : 'Add & Email-Invite Driver 👨‍✈️'}
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Only you (Business Owner) can create drivers. Login credentials are emailed directly to the driver so they can sign in right away.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
            <AlertCircle size={15} /> {error}
          </div>
        )}
        {notice && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
            <CheckCircle2 size={15} /> {notice}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-sm">
          <input required placeholder="Driver Full Name" className="border p-2.5 rounded-lg" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input
            type="email"
            required
            disabled={Boolean(editingId)}
            placeholder="Driver Email (for login & invite)"
            className="border p-2.5 rounded-lg disabled:bg-slate-100"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <input required placeholder="Mobile Number" className="border p-2.5 rounded-lg" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <input required placeholder="Heavy License No. (e.g. MH14-...)" className="border p-2.5 rounded-lg" value={form.licenseNumber} onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })} />
          <input
            type="password"
            minLength={6}
            placeholder={editingId ? 'New Password (optional)' : 'Password (leave blank to auto-generate)'}
            className="border p-2.5 rounded-lg"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <div className="flex gap-2">
            {editingId && (
              <button
                type="button"
                onClick={() => { setEditingId(null); setForm(EMPTY_FORM); }}
                className="px-4 py-2.5 border rounded-lg text-xs font-semibold hover:bg-slate-50"
              >
                Cancel
              </button>
            )}
            <button disabled={saving} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg font-bold transition">
              {saving ? 'Saving...' : editingId ? 'Update Driver' : 'Create & Email Credentials'}
            </button>
          </div>
        </form>
      </div>

      {/* Driver Cards */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b font-bold text-slate-900 text-sm flex items-center gap-2">
          <Users size={18} className="text-blue-600" /> Your Invited Drivers ({drivers.length})
        </div>

        {drivers.length === 0 ? (
          <p className="p-8 text-center text-xs text-slate-500">
            No drivers added under your business yet. Add a driver above to send their email login invite.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {drivers.map((d) => (
              <div key={d._id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-slate-900 text-sm">{d.name}</p>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold flex items-center gap-1">
                      <ShieldCheck size={12} /> Active Driver
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Email: <b>{d.email}</b> &bull; License: <b>{d.licenseNumber || 'N/A'}</b>
                  </p>
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <Phone size={12} /> {d.phone} &bull; Active Trips: <b>{d.activeTrips || 0}</b> &bull; Completed: <b>{d.completedTrips || 0}</b> &bull; Earnings: <b className="text-emerald-700">₹{(d.totalEarnings || 0).toLocaleString('en-IN')}</b>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => handleResendInvite(d)}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold flex items-center gap-1"
                  >
                    <Mail size={13} /> Resend Invite
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(d)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold flex items-center gap-1"
                  >
                    <Edit3 size={13} /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(d._id)}
                    className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600"
                    title="Delete Driver"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
