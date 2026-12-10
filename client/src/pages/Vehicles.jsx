import React, { useState, useEffect } from 'react';
import { nodeApi } from '../services/api';
import { Truck, Plus, Ruler, Weight, Trash2, Edit3, AlertCircle } from 'lucide-react';

const EMPTY_FORM = {
  registrationNumber: '',
  modelName: '',
  vehicleType: 'Truck',
  heightMeters: 3.5,
  widthMeters: 2.4,
  lengthMeters: 8.5,
  tareWeightTons: 6.5,
  maxPayloadTons: 16.0,
  odometerKm: 24000,
  daysSinceLastService: 45
};

export default function Vehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);

  const loadVehicles = async () => {
    try {
      setError('');
      const { data } = await nodeApi.get('/vehicles');
      setVehicles(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load fleet vehicles.');
    }
  };

  useEffect(() => {
    loadVehicles();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        registrationNumber: form.registrationNumber,
        modelName: form.modelName,
        vehicleType: form.vehicleType,
        dimensions: {
          heightMeters: Number(form.heightMeters),
          widthMeters: Number(form.widthMeters),
          lengthMeters: Number(form.lengthMeters)
        },
        weightSpecs: {
          tareWeightTons: Number(form.tareWeightTons),
          maxPayloadTons: Number(form.maxPayloadTons)
        },
        odometerKm: Number(form.odometerKm),
        daysSinceLastService: Number(form.daysSinceLastService)
      };

      if (editingId) {
        await nodeApi.put(`/vehicles/${editingId}`, payload);
        setEditingId(null);
      } else {
        await nodeApi.post('/vehicles', payload);
      }
      setForm(EMPTY_FORM);
      loadVehicles();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save vehicle.');
    }
  };

  const startEdit = (v) => {
    setEditingId(v._id);
    setError('');
    setForm({
      registrationNumber: v.registrationNumber,
      modelName: v.modelName,
      vehicleType: v.vehicleType || 'Truck',
      heightMeters: v.dimensions.heightMeters,
      widthMeters: v.dimensions.widthMeters,
      lengthMeters: v.dimensions.lengthMeters,
      tareWeightTons: v.weightSpecs.tareWeightTons,
      maxPayloadTons: v.weightSpecs.maxPayloadTons,
      odometerKm: v.odometerKm,
      daysSinceLastService: v.daysSinceLastService ?? 30
    });
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleDelete = async (id) => {
    try {
      await nodeApi.delete(`/vehicles/${id}`);
      loadVehicles();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete vehicle.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border">
        <h2 className="text-base sm:text-lg font-bold mb-4 flex items-center gap-2 text-slate-900">
          <Plus size={18} className="text-blue-600" /> {editingId ? 'Edit Truck Details' : 'Add New Truck / Vehicle'}
        </h2>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
            <AlertCircle size={15} /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 text-sm">
          <div>
            <label className="text-xs text-slate-600 font-semibold">Truck Number *</label>
            <input required placeholder="e.g. MH14AB1234" className="border p-2.5 rounded-lg w-full mt-1" value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })} />
          </div>
          <div>
            <label className="text-xs text-slate-600 font-semibold">Model Name *</label>
            <input required placeholder="e.g. Tata Prima 4028" className="border p-2.5 rounded-lg w-full mt-1" value={form.modelName} onChange={(e) => setForm({ ...form, modelName: e.target.value })} />
          </div>
          <div>
            <label className="text-xs text-slate-600 font-semibold">Vehicle Type</label>
            <select className="border p-2.5 rounded-lg w-full mt-1 bg-white" value={form.vehicleType} onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}>
              <option value="Truck">Truck</option>
              <option value="Trailer">Trailer</option>
              <option value="Dumper">Dumper</option>
              <option value="Tempo">Tempo</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-600 font-semibold">Height (meters) *</label>
            <input type="number" step="0.1" min="1" placeholder="e.g. 3.6" required className="border p-2.5 rounded-lg w-full mt-1" value={form.heightMeters} onChange={(e) => setForm({ ...form, heightMeters: e.target.value })} />
          </div>
          <div>
            <label className="text-xs text-slate-600 font-semibold">Length (meters) *</label>
            <input type="number" step="0.1" min="2" placeholder="e.g. 8.5" required className="border p-2.5 rounded-lg w-full mt-1" value={form.lengthMeters} onChange={(e) => setForm({ ...form, lengthMeters: e.target.value })} />
          </div>
          <div>
            <label className="text-xs text-slate-600 font-semibold">Width (meters) *</label>
            <input type="number" step="0.1" min="1" placeholder="e.g. 2.4" required className="border p-2.5 rounded-lg w-full mt-1" value={form.widthMeters} onChange={(e) => setForm({ ...form, widthMeters: e.target.value })} />
          </div>
          <div>
            <label className="text-xs text-slate-600 font-semibold">Empty Weight (Tons) *</label>
            <input type="number" step="0.5" min="0.5" placeholder="e.g. 8" required className="border p-2.5 rounded-lg w-full mt-1" value={form.tareWeightTons} onChange={(e) => setForm({ ...form, tareWeightTons: e.target.value })} />
          </div>
          <div>
            <label className="text-xs text-slate-600 font-semibold">Max Load Capacity (Tons) *</label>
            <input type="number" step="0.5" min="0.5" placeholder="e.g. 18" required className="border p-2.5 rounded-lg w-full mt-1" value={form.maxPayloadTons} onChange={(e) => setForm({ ...form, maxPayloadTons: e.target.value })} />
          </div>
          <div>
            <label className="text-xs text-slate-600 font-semibold">Odometer (km)</label>
            <input type="number" min="0" placeholder="e.g. 24000" className="border p-2.5 rounded-lg w-full mt-1" value={form.odometerKm} onChange={(e) => setForm({ ...form, odometerKm: e.target.value })} />
          </div>
          <div className="flex items-end gap-2">
            <button className="flex-1 bg-indigo-600 text-white py-2.5 rounded-lg font-bold hover:bg-indigo-700 transition">
              {editingId ? 'Update' : 'Save Vehicle'}
            </button>
            {editingId && (
              <button type="button" onClick={handleCancel} className="px-3 py-2.5 border rounded-lg text-xs font-semibold hover:bg-slate-50">
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {vehicles.map((v) => (
          <div key={v._id} className="bg-white p-5 rounded-2xl border shadow-sm space-y-3">
            <div className="flex justify-between items-center">
              <span className="font-mono font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg text-xs">{v.registrationNumber}</span>
              <div className="flex items-center gap-1.5">
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold">{v.status}</span>
                <button onClick={() => startEdit(v)} className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-slate-100"><Edit3 size={14} /></button>
                <button onClick={() => handleDelete(v._id)} className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-rose-50"><Trash2 size={14} /></button>
              </div>
            </div>
            <p className="font-semibold text-slate-900 flex items-center gap-2 text-sm">
              <Truck size={16} className="text-indigo-600" /> {v.modelName} <span className="text-xs text-slate-400">({v.vehicleType})</span>
            </p>
            <div className="text-xs text-slate-600 space-y-1.5 bg-slate-50 p-3 rounded-xl border border-slate-100">
              <p className="flex items-center gap-1.5">
                <Ruler size={14} className="text-slate-400" />
                H: <b>{v.dimensions.heightMeters}m</b> | L: <b>{v.dimensions.lengthMeters}m</b> | W: <b>{v.dimensions.widthMeters}m</b>
              </p>
              <p className="flex items-center gap-1.5">
                <Weight size={14} className="text-slate-400" />
                Tare: <b>{v.weightSpecs.tareWeightTons}T</b> | Max Load: <b>{v.weightSpecs.maxPayloadTons}T</b>
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
