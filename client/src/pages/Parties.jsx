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
      setParties(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load customers & suppliers.');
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
      setError(err.response?.data?.error || 'Failed to save record.');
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
      setError(err.response?.data?.error || 'Failed to delete record.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 sm:p-6 rounded-xl border border-slate-200 shadow-xs">
        <h2 className="text-base sm:text-lg font-bold mb-4 flex items-center gap-2 text-slate-900">
          <UserPlus size={18} className="text-blue-600" /> {editingId ? 'Update Customer / Supplier' : 'Add Customer or Material Supplier'}
        </h2>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
            <AlertCircle size={15} /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-sm">
          <div>
            <label className="text-xs font-semibold text-slate-600">Business or Person Name *</label>
            <input required placeholder="e.g. Patil Constructions" className="border p-2.5 rounded-lg w-full mt-1" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Party Type *</label>
            <select className="border p-2.5 rounded-lg bg-white w-full mt-1" value={form.partyType} onChange={(e) => setForm({ ...form, partyType: e.target.value })}>
              <option value="Customer">Customer (You drop goods / Sell to)</option>
              <option value="Supplier">Supplier (You take material / Buy from)</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Mobile Number *</label>
            <input required placeholder="e.g. +91 98765 43210" className="border p-2.5 rounded-lg w-full mt-1" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Billing Email (For PDF Invoices)</label>
            <input type="email" placeholder="e.g. billing@company.com" className="border p-2.5 rounded-lg w-full mt-1" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">GSTIN (Optional)</label>
            <input placeholder="e.g. 27AABCD1234E1Z5" className="border p-2.5 rounded-lg w-full mt-1" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Site / Office Address *</label>
            <input required placeholder="e.g. Pimpri, Pune, Maharashtra" className="border p-2.5 rounded-lg w-full mt-1" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <div className="sm:col-span-2 lg:col-span-3 flex gap-2 justify-end">
            {editingId && (
              <button type="button" onClick={() => { setEditingId(null); setForm(EMPTY_FORM); }} className="px-4 py-2 border rounded-lg text-xs font-semibold hover:bg-slate-50">
                Cancel
              </button>
            )}
            <button className="w-full sm:w-auto px-6 bg-blue-600 text-white py-2.5 rounded-lg font-bold hover:bg-blue-700 transition">
              {editingId ? 'Update Details' : 'Save Customer / Supplier'}
            </button>
          </div>
        </form>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
        <div className="p-4 border-b font-bold flex items-center gap-2 text-slate-900 text-sm">
          <Users size={18} className="text-blue-600" /> Customers &amp; Suppliers Khata
        </div>
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
            <tr>
              <th className="p-3.5">Name</th>
              <th className="p-3.5">Type</th>
              <th className="p-3.5">Contact &amp; Email</th>
              <th className="p-3.5 text-right">Total Bill</th>
              <th className="p-3.5 text-right">Paid</th>
              <th className="p-3.5 text-right">Balance Due</th>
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
                <td className="p-3.5 text-right">₹{(p.totalBilled || 0).toLocaleString('en-IN')}</td>
                <td className="p-3.5 text-right text-emerald-600 font-medium">₹{(p.totalPaid || 0).toLocaleString('en-IN')}</td>
                <td className="p-3.5 text-right font-bold text-rose-600">₹{(p.pendingBalance || 0).toLocaleString('en-IN')}</td>
                <td className="p-3.5 text-right">
                  <div className="inline-flex gap-1.5">
                    <button onClick={() => startEdit(p)} className="p-1.5 text-slate-500 hover:text-blue-600 rounded-lg hover:bg-slate-100"><Edit3 size={14} /></button>
                    <button onClick={() => handleDelete(p._id)} className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-rose-50"><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {parties.map((p) => (
          <div key={p._id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-2.5 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-bold text-sm text-slate-900">{p.name}</p>
                <p className="text-slate-500">{p.phone} {p.email ? `• ${p.email}` : ''}</p>
                <p className="text-slate-400">{p.address}</p>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full font-semibold ${p.partyType === 'Customer' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>
                {p.partyType}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-lg border">
              <div><span className="text-slate-500">Total</span><p className="font-bold">₹{(p.totalBilled || 0).toLocaleString('en-IN')}</p></div>
              <div><span className="text-slate-500">Paid</span><p className="font-bold text-emerald-600">₹{(p.totalPaid || 0).toLocaleString('en-IN')}</p></div>
              <div><span className="text-slate-500">Due</span><p className="font-bold text-rose-600">₹{(p.pendingBalance || 0).toLocaleString('en-IN')}</p></div>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => startEdit(p)} className="px-3 py-1.5 rounded-lg border text-slate-700 font-semibold flex items-center gap-1"><Edit3 size={12} /> Edit</button>
              <button onClick={() => handleDelete(p._id)} className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 font-semibold flex items-center gap-1"><Trash2 size={12} /> Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
