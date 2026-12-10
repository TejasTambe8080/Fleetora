import React, { useState, useEffect } from 'react';
import { nodeApi } from '../services/api';
import { Users, UserPlus, Trash2, Edit3, AlertCircle } from 'lucide-react';

const EMPTY_FORM = { name: '', partyType: 'Customer', phone: '', email: '', gstin: '', address: '' };

export default function Parties() {
  const [parties, setParties] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);

  const loadParties = async () => {
    try {
      setError('');
      const { data } = await nodeApi.get('/parties');
      setParties(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load party records.');
    }
  };

  useEffect(() => {
    loadParties();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        name: form.name,
        partyType: form.partyType,
        phone: form.phone,
        email: form.email,
        gstin: form.gstin,
        address: form.address
      };
      if (editingId) {
        await nodeApi.put(`/parties/${editingId}`, payload);
        setEditingId(null);
      } else {
        await nodeApi.post('/parties', payload);
      }
      setForm(EMPTY_FORM);
      loadParties();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save party.');
    }
  };

  const startEdit = (p) => {
    setEditingId(p._id);
    setError('');
    setForm({
      name: p.name || '',
      partyType: p.partyType || 'Customer',
      phone: p.phone || '',
      email: p.email || '',
      gstin: p.gstin || '',
      address: p.address || ''
    });
  };

  const handleDelete = async (id) => {
    try {
      await nodeApi.delete(`/parties/${id}`);
      loadParties();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete party.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border shadow-sm">
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
          <UserPlus size={18} className="text-indigo-600" /> {editingId ? 'Edit Party Record' : 'Add Raw Material Supplier or End-User Customer'}
        </h2>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
            <AlertCircle size={15} /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-sm">
          <input required placeholder="Business / Customer Name" className="border p-2.5 rounded-lg" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <select className="border p-2.5 rounded-lg bg-white" value={form.partyType} onChange={(e) => setForm({ ...form, partyType: e.target.value })}>
            <option value="Customer">End-User Customer (Sales)</option>
            <option value="Supplier">Raw Material Supplier (Purchase)</option>
          </select>
          <input required placeholder="Phone Number" className="border p-2.5 rounded-lg" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <input type="email" placeholder="Billing Email (for Invoice PDF delivery)" className="border p-2.5 rounded-lg" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input placeholder="GSTIN (Optional)" className="border p-2.5 rounded-lg" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} />
          <input required placeholder="Site / Office Address" className="border p-2.5 rounded-lg" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <div className="md:col-span-3 flex gap-2 justify-end">
            {editingId && (
              <button type="button" onClick={() => { setEditingId(null); setForm(EMPTY_FORM); }} className="px-4 py-2 border rounded-lg text-xs font-semibold hover:bg-slate-50">
                Cancel
              </button>
            )}
            <button className="px-6 bg-indigo-600 text-white py-2.5 rounded-lg font-bold hover:bg-indigo-700 transition">
              {editingId ? 'Update Party' : 'Save Party Record'}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-2xl border shadow-sm overflow-x-auto">
        <div className="p-4 border-b font-bold flex items-center gap-2 text-slate-900">
          <Users size={18} className="text-indigo-600" /> Party Accounting Ledger (CRUD)
        </div>
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
            <tr>
              <th className="p-3.5">Party Name</th>
              <th className="p-3.5">Role</th>
              <th className="p-3.5">Contact & Email</th>
              <th className="p-3.5 text-right">Billed</th>
              <th className="p-3.5 text-right">Paid</th>
              <th className="p-3.5 text-right">Pending Due</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {parties.map((p) => (
              <tr key={p._id} className="border-t hover:bg-slate-50/70">
                <td className="p-3.5 font-semibold text-slate-900">{p.name}</td>
                <td className="p-3.5">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${p.partyType === 'Customer' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>
                    {p.partyType}
                  </span>
                </td>
                <td className="p-3.5 text-xs text-slate-500">
                  <p>{p.phone} {p.email ? `• ${p.email}` : ''}</p>
                  <p className="text-slate-400">{p.address}</p>
                </td>
                <td className="p-3.5 text-right">₹{p.totalBilled.toLocaleString('en-IN')}</td>
                <td className="p-3.5 text-right text-emerald-600 font-medium">₹{p.totalPaid.toLocaleString('en-IN')}</td>
                <td className="p-3.5 text-right font-bold text-rose-600">₹{p.pendingBalance.toLocaleString('en-IN')}</td>
                <td className="p-3.5 text-right">
                  <div className="inline-flex gap-1.5">
                    <button onClick={() => startEdit(p)} className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-slate-100"><Edit3 size={14} /></button>
                    <button onClick={() => handleDelete(p._id)} className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-rose-50"><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
