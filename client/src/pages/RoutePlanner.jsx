import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup, CircleMarker } from 'react-leaflet';
import { nodeApi } from '../services/api';
import MapAutoBounds from '../components/MapAutoBounds';
import { Navigation, AlertTriangle, CheckCircle, UserCheck, Trash2, AlertCircle, Camera, UserPlus, Edit3 } from 'lucide-react';

const PRESET_CORRIDORS = [
  { label: 'Chaufula → Pimpri (Pune)', originName: 'Chaufula Brick Yard, Pune', originLat: 18.4981, originLng: 74.2815, destName: 'Pimpri Construction Site, Pune', destLat: 18.6298, destLng: 73.7997 },
  { label: 'Chakan → Navi Mumbai (JNPT)', originName: 'Chakan Industrial Hub, Pune', originLat: 18.7606, originLng: 73.8636, destName: 'JNPT Port Gate, Navi Mumbai', destLat: 18.9498, destLng: 72.9511 },
  { label: 'Nashik → Thane Logistics Park', originName: 'Ambad MIDC, Nashik', originLat: 19.9585, originLng: 73.7393, destName: 'Bhiwandi Logistics Park, Thane', destLat: 19.2813, destLng: 73.0483 }
];

const INITIAL_FORM = {
  driverId: '',
  vehicleId: '',
  supplierId: '',
  customerId: '',
  originName: 'Chaufula Brick Yard, Pune',
  originLat: 18.4981,
  originLng: 74.2815,
  destName: 'Pimpri Construction Site, Pune',
  destLat: 18.6298,
  destLng: 73.7997,
  cargoDescription: 'Red Clay Bricks (4000 Units)',
  cargoWeightTons: 12,
  materialCostPrice: 9000,
  sellingPrice: 18000,
  driverEarning: 2200,
  tollAndMiscCost: 1200
};

function extractList(data, nestedKey) {
  if (Array.isArray(data)) return data;
  if (nestedKey && Array.isArray(data?.[nestedKey])) return data[nestedKey];
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

export default function RoutePlanner({ onNavigate }) {
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [trips, setTrips] = useState([]);
  const [activeTrip, setActiveTrip] = useState(null);
  const [editingTripId, setEditingTripId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [showQuickDriver, setShowQuickDriver] = useState(false);
  const [savingQuickDriver, setSavingQuickDriver] = useState(false);
  const [quickDriver, setQuickDriver] = useState({
    name: '',
    email: '',
    phone: '',
    licenseNumber: '',
    password: ''
  });

  const [quickPartyType, setQuickPartyType] = useState(null); // 'Supplier' | 'Customer' | null
  const [quickParty, setQuickParty] = useState({ name: '', phone: '', email: '', address: '' });

  const [form, setForm] = useState(INITIAL_FORM);

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [vSettled, dSettledPrimary, pSettled, tSettled] = await Promise.allSettled([
        nodeApi.get('/vehicles'),
        nodeApi.get('/drivers'),
        nodeApi.get('/parties'),
        nodeApi.get('/trips')
      ]);

      let dSettled = dSettledPrimary;
      if (dSettled.status === 'rejected') {
        try {
          const fallbackRes = await nodeApi.get('/auth/drivers');
          dSettled = { status: 'fulfilled', value: fallbackRes };
        } catch {
          // Keep original rejection so error banner surfaces it
        }
      }

      const vList = vSettled.status === 'fulfilled' ? extractList(vSettled.value.data) : [];
      const dList = dSettled.status === 'fulfilled' ? extractList(dSettled.value.data, 'drivers') : [];
      const pList = pSettled.status === 'fulfilled' ? extractList(pSettled.value.data) : [];
      const tList = tSettled.status === 'fulfilled' ? extractList(tSettled.value.data) : [];

      setVehicles(vList);
      setDrivers(dList);
      setSuppliers(pList.filter((p) => p.partyType === 'Supplier'));
      setCustomers(pList.filter((p) => p.partyType === 'Customer'));
      setTrips(tList);

      setForm((f) => ({
        ...f,
        vehicleId: vList.some((v) => v._id === f.vehicleId) ? f.vehicleId : (vList[0]?._id || ''),
        driverId: dList.some((d) => d._id === f.driverId) ? f.driverId : (dList[0]?._id || '')
      }));
      setActiveTrip((prev) => (prev ? tList.find((t) => t._id === prev._id) || tList[0] || null : tList[0] || null));

      const firstFailed = [dSettled, vSettled, pSettled, tSettled].find((r) => r.status === 'rejected');
      if (firstFailed) {
        setError(firstFailed.reason?.response?.data?.error || 'Failed to load some routing data.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const applyPreset = (idx) => {
    const p = PRESET_CORRIDORS[idx];
    if (!p) return;
    setForm((f) => ({
      ...f,
      originName: p.originName,
      originLat: p.originLat,
      originLng: p.originLng,
      destName: p.destName,
      destLat: p.destLat,
      destLng: p.destLng
    }));
  };

  const handleQuickAddParty = async (e) => {
    e.preventDefault();
    if (!quickPartyType) return;
    setError('');
    try {
      const { data } = await nodeApi.post('/parties', {
        ...quickParty,
        partyType: quickPartyType
      });
      if (quickPartyType === 'Supplier') {
        setSuppliers((prev) => [data, ...prev]);
        setForm((f) => ({ ...f, supplierId: data._id }));
      } else {
        setCustomers((prev) => [data, ...prev]);
        setForm((f) => ({ ...f, customerId: data._id }));
      }
      setQuickParty({ name: '', phone: '', email: '', address: '' });
      setQuickPartyType(null);
      setNotice(`Added new ${quickPartyType}: ${data.name}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save party.');
    }
  };

  const handleQuickAddDriver = async () => {
    if (!quickDriver.name.trim() || !quickDriver.email.trim()) {
      setError('Driver name and email are required.');
      return;
    }
    setError('');
    setNotice('');
    setSavingQuickDriver(true);
    try {
      const { data } = await nodeApi.post('/drivers', {
        name: quickDriver.name.trim(),
        email: quickDriver.email.trim(),
        phone: quickDriver.phone.trim(),
        licenseNumber: quickDriver.licenseNumber.trim(),
        ...(quickDriver.password ? { password: quickDriver.password } : {})
      });
      const created = data.driver || data;
      if (created?._id) {
        setDrivers((prev) => [created, ...prev.filter((d) => d._id !== created._id)]);
        setForm((f) => ({ ...f, driverId: created._id }));
      }
      setQuickDriver({ name: '', email: '', phone: '', licenseNumber: '', password: '' });
      setShowQuickDriver(false);
      setNotice(data.message || `Added new driver: ${created?.name || quickDriver.name}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add driver.');
    } finally {
      setSavingQuickDriver(false);
    }
  };

  const startEditTrip = (t) => {
    setEditingTripId(t._id);
    setActiveTrip(t);
    setError('');
    setNotice('');
    setForm({
      driverId: t.driver?._id || t.driver || '',
      vehicleId: t.vehicle?._id || '',
      supplierId: t.supplier?._id || '',
      customerId: t.customer?._id || '',
      originName: t.origin?.name || '',
      originLat: t.origin?.lat ?? 18.4981,
      originLng: t.origin?.lng ?? 74.2815,
      destName: t.destination?.name || '',
      destLat: t.destination?.lat ?? 18.6298,
      destLng: t.destination?.lng ?? 73.7997,
      cargoDescription: t.cargoDescription || '',
      cargoWeightTons: t.cargoWeightTons ?? 12,
      materialCostPrice: t.financials?.materialCostPrice ?? 0,
      sellingPrice: t.financials?.sellingPrice ?? t.financials?.freightRevenue ?? 18000,
      driverEarning: t.financials?.driverEarning ?? 2200,
      tollAndMiscCost: t.financials?.tollAndMiscCost ?? 1200
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOptimizeOrUpdate = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      const payload = {
        driverId: form.driverId,
        vehicleId: form.vehicleId,
        supplierId: form.supplierId || undefined,
        customerId: form.customerId || undefined,
        origin: { name: form.originName, lat: Number(form.originLat), lng: Number(form.originLng) },
        destination: { name: form.destName, lat: Number(form.destLat), lng: Number(form.destLng) },
        cargoDescription: form.cargoDescription,
        cargoWeightTons: Number(form.cargoWeightTons),
        materialCostPrice: Number(form.materialCostPrice) || 0,
        sellingPrice: Number(form.sellingPrice) || 0,
        freightRevenue: Number(form.sellingPrice) || 0,
        driverEarning: Number(form.driverEarning) || 0,
        tollAndMiscCost: Number(form.tollAndMiscCost) || 0
      };

      if (editingTripId) {
        const { data } = await nodeApi.put(`/trips/${editingTripId}`, payload);
        setActiveTrip(data);
        setEditingTripId(null);
        setForm((f) => ({ ...INITIAL_FORM, driverId: f.driverId, vehicleId: f.vehicleId }));
        setNotice(`Updated trip ${data.tripCode} successfully.`);
      } else {
        const { data } = await nodeApi.post('/trips/optimize', payload);
        setActiveTrip(data);
        setNotice(`Assigned ${data.tripCode} to ${data.driverName} and sent email + portal alert.`);
      }
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save trip.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestCamera = async (tripId) => {
    setError('');
    setNotice('');
    try {
      const { data } = await nodeApi.post(`/trips/${tripId}/request-camera`);
      setNotice(data.message);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to request camera check.');
    }
  };

  const handleApproveTrip = async (tripId) => {
    setError('');
    setNotice('');
    try {
      const { data } = await nodeApi.post(`/trips/${tripId}/approve`);
      setNotice(`Approved trip ${data.tripCode}. Vehicle released and driver earning credited!`);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to approve trip.');
    }
  };

  const handleDeleteTrip = async (id) => {
    try {
      await nodeApi.delete(`/trips/${id}`);
      if (activeTrip?._id === id) setActiveTrip(null);
      if (editingTripId === id) setEditingTripId(null);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete trip.');
    }
  };

  const selectedVehicle = vehicles.find((v) => v._id === form.vehicleId);
  const routeCoords = activeTrip?.routeValidation?.routeCoordinates || [];
  const restrictedZones = activeTrip?.routeValidation?.restrictedZones || [];
  const roadStatus = activeTrip?.routeValidation?.roadStatus || 'ROAD_OK';

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
          <AlertCircle size={15} /> {error}
        </div>
      )}
      {notice && (
        <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-5 sm:p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold flex items-center gap-2 text-slate-900">
              <Navigation size={18} className="text-blue-600" />
              {editingTripId ? 'Edit Trip Details' : 'Assign Trip & Check Route 🗺️'}
            </h2>
            {editingTripId && (
              <button
                type="button"
                onClick={() => {
                  setEditingTripId(null);
                  setForm((f) => ({ ...INITIAL_FORM, driverId: f.driverId, vehicleId: f.vehicleId }));
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PRESET_CORRIDORS.map((c, idx) => (
              <button
                key={c.label}
                type="button"
                onClick={() => applyPreset(idx)}
                className="text-[11px] px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-50 hover:text-blue-700 font-semibold text-slate-600 transition"
              >
                {c.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleOptimizeOrUpdate} className="space-y-3 text-sm">
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600">Select Driver *</label>
                <button
                  type="button"
                  onClick={() => setShowQuickDriver((prev) => !prev)}
                  className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1"
                >
                  <UserPlus size={12} /> + New Driver
                </button>
              </div>
              <select
                required
                className="border p-2.5 rounded-lg w-full mt-1 bg-white"
                value={form.driverId}
                onChange={(e) => setForm({ ...form, driverId: e.target.value })}
              >
                <option value="">
                  {loading
                    ? '-- Loading drivers... --'
                    : drivers.length === 0
                      ? '-- No drivers available --'
                      : '-- Choose Your Driver --'}
                </option>
                {drivers.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name} ({d.email})
                  </option>
                ))}
              </select>

              {!loading && drivers.length === 0 && !showQuickDriver && (
                <div className="mt-1.5 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex flex-wrap items-center justify-between gap-2">
                  <span>No drivers found under your business.</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowQuickDriver(true)}
                      className="font-bold text-blue-700 hover:underline"
                    >
                      + Add Driver Now
                    </button>
                    {onNavigate && (
                      <button
                        type="button"
                        onClick={() => onNavigate('drivers')}
                        className="font-bold text-slate-700 hover:underline"
                      >
                        Open My Drivers
                      </button>
                    )}
                  </div>
                </div>
              )}

              {showQuickDriver && (
                <div className="mt-2 p-3 bg-blue-50/70 border border-blue-200 rounded-xl space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-blue-900">Quick Add New Driver</p>
                    <button
                      type="button"
                      onClick={() => setShowQuickDriver(false)}
                      className="text-slate-500 hover:text-slate-800 font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                  <input
                    placeholder="Driver Full Name *"
                    className="border bg-white p-2 rounded-lg w-full"
                    value={quickDriver.name}
                    onChange={(e) => setQuickDriver({ ...quickDriver, name: e.target.value })}
                  />
                  <input
                    type="email"
                    placeholder="Driver Email (for login & invite) *"
                    className="border bg-white p-2 rounded-lg w-full"
                    value={quickDriver.email}
                    onChange={(e) => setQuickDriver({ ...quickDriver, email: e.target.value })}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      placeholder="Mobile Number"
                      className="border bg-white p-2 rounded-lg"
                      value={quickDriver.phone}
                      onChange={(e) => setQuickDriver({ ...quickDriver, phone: e.target.value })}
                    />
                    <input
                      placeholder="License No."
                      className="border bg-white p-2 rounded-lg"
                      value={quickDriver.licenseNumber}
                      onChange={(e) => setQuickDriver({ ...quickDriver, licenseNumber: e.target.value })}
                    />
                  </div>
                  <input
                    type="password"
                    placeholder="Password (optional, auto-generated if blank)"
                    className="border bg-white p-2 rounded-lg w-full"
                    value={quickDriver.password}
                    onChange={(e) => setQuickDriver({ ...quickDriver, password: e.target.value })}
                  />
                  <button
                    type="button"
                    disabled={savingQuickDriver}
                    onClick={handleQuickAddDriver}
                    className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold disabled:opacity-60"
                  >
                    {savingQuickDriver ? 'Saving...' : 'Save & Select Driver'}
                  </button>
                </div>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Select Truck (Height / Length / Load) *</label>
              <select
                required
                className="border p-2.5 rounded-lg w-full mt-1 bg-white"
                value={form.vehicleId}
                onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}
              >
                <option value="">-- Choose Truck --</option>
                {vehicles.map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.registrationNumber} — {v.modelName} (H:{v.dimensions.heightMeters}m | L:{v.dimensions.lengthMeters}m | Max:{v.weightSpecs.maxPayloadTons}T)
                  </option>
                ))}
              </select>
              {selectedVehicle && (
                <p className="text-[11px] text-slate-500 mt-1">
                  Road limits checked for Height <b>{selectedVehicle.dimensions.heightMeters}m</b> &amp; Length <b>{selectedVehicle.dimensions.lengthMeters}m</b>
                </p>
              )}
            </div>

            {/* Side 1: Pickup Supplier (Take Material) */}
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600">1. Pickup From (Supplier — Buy Material)</label>
                <button
                  type="button"
                  onClick={() => setQuickPartyType(quickPartyType === 'Supplier' ? null : 'Supplier')}
                  className="text-[11px] font-bold text-amber-700 hover:underline flex items-center gap-1"
                >
                  <UserPlus size={12} /> + New Supplier
                </button>
              </div>
              <select
                className="border p-2.5 rounded-lg w-full mt-1 bg-white"
                value={form.supplierId}
                onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
              >
                <option value="">-- Select Material Supplier --</option>
                {suppliers.map((s) => (
                  <option key={s._id} value={s._id}>{s.name} ({s.address})</option>
                ))}
              </select>
            </div>

            {/* Side 2: Drop Customer (Deliver Goods) */}
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600">2. Drop To (Customer — Sell Goods)</label>
                <button
                  type="button"
                  onClick={() => setQuickPartyType(quickPartyType === 'Customer' ? null : 'Customer')}
                  className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1"
                >
                  <UserPlus size={12} /> + New Customer
                </button>
              </div>
              <select
                className="border p-2.5 rounded-lg w-full mt-1 bg-white"
                value={form.customerId}
                onChange={(e) => setForm({ ...form, customerId: e.target.value })}
              >
                <option value="">-- Select End Customer --</option>
                {customers.map((c) => (
                  <option key={c._id} value={c._id}>{c.name} ({c.address})</option>
                ))}
              </select>
            </div>

            {quickPartyType && (
              <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl space-y-2 text-xs">
                <p className="font-bold text-blue-900">Quick Add New {quickPartyType}</p>
                <input placeholder={`${quickPartyType} Name`} className="border bg-white p-2 rounded-lg w-full" value={quickParty.name} onChange={(e) => setQuickParty({ ...quickParty, name: e.target.value })} />
                <div className="grid grid-cols-2 gap-2">
                  <input placeholder="Phone" className="border bg-white p-2 rounded-lg" value={quickParty.phone} onChange={(e) => setQuickParty({ ...quickParty, phone: e.target.value })} />
                  <input placeholder="Email (Optional)" className="border bg-white p-2 rounded-lg" value={quickParty.email} onChange={(e) => setQuickParty({ ...quickParty, email: e.target.value })} />
                </div>
                <input placeholder="Site / Office Address" className="border bg-white p-2 rounded-lg w-full" value={quickParty.address} onChange={(e) => setQuickParty({ ...quickParty, address: e.target.value })} />
                <button type="button" onClick={handleQuickAddParty} className="w-full py-2 bg-blue-600 text-white rounded-lg font-bold">
                  Save &amp; Select {quickPartyType}
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div className="col-span-2">
                <label className="text-[11px] text-slate-600 font-semibold">Pickup Location Name *</label>
                <input required placeholder="e.g. Chaufula Brick Yard, Pune" className="border p-2 rounded-lg w-full mt-0.5" value={form.originName} onChange={(e) => setForm({ ...form, originName: e.target.value })} />
              </div>
              <input type="number" step="any" required placeholder="Origin Lat" className="border p-2 rounded-lg" value={form.originLat} onChange={(e) => setForm({ ...form, originLat: e.target.value })} />
              <input type="number" step="any" required placeholder="Origin Lng" className="border p-2 rounded-lg" value={form.originLng} onChange={(e) => setForm({ ...form, originLng: e.target.value })} />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="col-span-2">
                <label className="text-[11px] text-slate-600 font-semibold">Drop Location Name *</label>
                <input required placeholder="e.g. Pimpri Site, Pune" className="border p-2 rounded-lg w-full mt-0.5" value={form.destName} onChange={(e) => setForm({ ...form, destName: e.target.value })} />
              </div>
              <input type="number" step="any" required placeholder="Dest Lat" className="border p-2 rounded-lg" value={form.destLat} onChange={(e) => setForm({ ...form, destLat: e.target.value })} />
              <input type="number" step="any" required placeholder="Dest Lng" className="border p-2 rounded-lg" value={form.destLng} onChange={(e) => setForm({ ...form, destLng: e.target.value })} />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="col-span-2">
                <label className="text-[11px] text-slate-600 font-semibold">Material / Goods Description</label>
                <input placeholder="e.g. Red Clay Bricks (4000 Units)" className="border p-2 rounded-lg w-full mt-0.5" value={form.cargoDescription} onChange={(e) => setForm({ ...form, cargoDescription: e.target.value })} />
              </div>
              <div>
                <label className="text-[11px] text-slate-600 font-semibold">Cost Price (₹ Buy)</label>
                <input type="number" min="0" placeholder="e.g. 9000" className="border p-2 rounded-lg w-full mt-0.5" value={form.materialCostPrice} onChange={(e) => setForm({ ...form, materialCostPrice: e.target.value })} />
              </div>
              <div>
                <label className="text-[11px] text-slate-600 font-semibold">Selling Price (₹ Bill)</label>
                <input type="number" min="0" placeholder="e.g. 18000" className="border p-2 rounded-lg w-full mt-0.5" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })} />
              </div>
              <div>
                <label className="text-[11px] text-slate-600 font-semibold">Cargo Weight (Tons)</label>
                <input type="number" step="0.5" min="0.5" placeholder="e.g. 12" className="border p-2 rounded-lg w-full mt-0.5" value={form.cargoWeightTons} onChange={(e) => setForm({ ...form, cargoWeightTons: e.target.value })} />
              </div>
              <div>
                <label className="text-[11px] text-slate-600 font-semibold">Driver Pay (₹)</label>
                <input type="number" min="0" placeholder="e.g. 2200" className="border p-2 rounded-lg w-full mt-0.5" value={form.driverEarning} onChange={(e) => setForm({ ...form, driverEarning: e.target.value })} />
              </div>
            </div>

            <button
              disabled={submitting}
              className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-bold hover:bg-blue-700 flex items-center justify-center gap-1.5 transition"
            >
              <UserCheck size={16} />
              {submitting ? 'Saving...' : editingTripId ? 'Save Trip Changes' : 'Assign Trip & Notify Driver'}
            </button>
          </form>

          {activeTrip && (
            <div className="p-4 rounded-xl bg-slate-50 border space-y-2 text-xs">
              <div className="font-bold text-sm">
                {activeTrip.routeValidation.isSafeForVehicle ? (
                  <span className="text-emerald-700 flex items-center gap-1">
                    <CheckCircle size={16} /> {activeTrip.tripCode} &bull; {activeTrip.routeValidation.corridorName}
                  </span>
                ) : (
                  <span className="text-rose-600 flex items-center gap-1">
                    <AlertTriangle size={16} /> Overload Warning
                  </span>
                )}
              </div>
              {activeTrip.routeValidation.warnings.map((w, idx) => (
                <p key={idx} className="text-amber-800 bg-amber-50 p-2 rounded-lg border border-amber-200">{w}</p>
              ))}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t">
                <p>Cost Price: <b>₹{(activeTrip.financials?.materialCostPrice || 0).toLocaleString('en-IN')}</b></p>
                <p>Selling Price: <b>₹{(activeTrip.financials?.sellingPrice ?? activeTrip.financials?.freightRevenue ?? 0).toLocaleString('en-IN')}</b></p>
                <p>Distance: <b>{activeTrip.distanceKm} km</b></p>
                <p>Net Profit: <b className="text-emerald-700">₹{(activeTrip.financials?.estimatedNetProfit || 0).toLocaleString('en-IN')}</b></p>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col min-h-[420px] lg:min-h-[540px]">
          <div className="px-4 py-3 border-b bg-slate-50 flex flex-wrap justify-between items-center gap-2 text-xs">
            <span className="font-bold text-slate-800">Truck Route on Map (Height, Length &amp; Weight Checked)</span>
            <span
              className={`px-2.5 py-0.5 rounded-full font-bold ${
                roadStatus === 'ROAD_OK'
                  ? 'bg-emerald-100 text-emerald-800'
                  : roadStatus === 'CAUTION_BYPASS'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-rose-100 text-rose-800'
              }`}
            >
              {roadStatus === 'ROAD_OK' ? 'Road is Clear' : roadStatus === 'CAUTION_BYPASS' ? `${restrictedZones.length} Restricted Bridge/Road Bypassed` : 'Overload Warning'}
            </span>
          </div>
          <div className="flex-1 min-h-[360px] lg:min-h-[490px]">
            <MapContainer center={[18.56, 74.04]} zoom={10} style={{ height: '100%', minHeight: '360px', width: '100%' }}>
              <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {activeTrip && (
                <>
                  <MapAutoBounds positions={routeCoords} />
                  <Marker position={[activeTrip.origin.lat, activeTrip.origin.lng]}>
                    <Popup><b>Pickup:</b> {activeTrip.origin.name}</Popup>
                  </Marker>
                  <Marker position={[activeTrip.destination.lat, activeTrip.destination.lng]}>
                    <Popup><b>Drop:</b> {activeTrip.destination.name}</Popup>
                  </Marker>
                  {restrictedZones.map((zone, idx) => (
                    <CircleMarker
                      key={idx}
                      center={[zone.lat, zone.lng]}
                      radius={10}
                      pathOptions={{ color: '#b45309', fillColor: '#f59e0b', fillOpacity: 0.75 }}
                    >
                      <Popup>
                        <div className="text-xs space-y-1">
                          <p className="font-bold text-rose-700">{zone.name}</p>
                          <p>{zone.limitType}: <b>{zone.limitValue}</b></p>
                          <p>Your Vehicle: <b>{zone.vehicleValue}</b></p>
                          <p className="text-emerald-700 font-semibold">Status: Safely Bypassed</p>
                        </div>
                      </Popup>
                    </CircleMarker>
                  ))}
                  <Polyline positions={routeCoords} color={activeTrip.routeValidation.isSafeForVehicle ? '#2563eb' : '#e11d48'} weight={5} />
                </>
              )}
            </MapContainer>
          </div>
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
        <div className="p-4 border-b font-bold text-slate-900 text-sm">All Trips (Click a row to view route, or Edit / Approve / Delete)</div>
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-600">
            <tr>
              <th className="p-3.5">Trip</th>
              <th className="p-3.5">Pickup (Supplier) &rarr; Drop (Customer)</th>
              <th className="p-3.5">Driver &amp; Truck</th>
              <th className="p-3.5 text-right">Cost / Sell (₹)</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {trips.map((t) => (
              <tr
                key={t._id}
                onClick={() => setActiveTrip(t)}
                className={`border-t cursor-pointer hover:bg-blue-50/40 ${activeTrip?._id === t._id ? 'bg-blue-50/60' : ''}`}
              >
                <td className="p-3.5 font-mono font-bold text-blue-700">{t.tripCode}</td>
                <td className="p-3.5 text-xs">
                  <p className="font-semibold text-slate-800">
                    {t.supplier?.name || t.origin?.name} &rarr; {t.customer?.name || t.destination?.name}
                  </p>
                  <p className="text-slate-500">{t.cargoDescription} ({t.cargoWeightTons}T)</p>
                </td>
                <td className="p-3.5 text-xs">
                  <p className="font-bold text-slate-900">{t.driverName}</p>
                  <p className="text-slate-500">{t.vehicle?.registrationNumber} &bull; Cam: {t.sobrietyCheck?.status}</p>
                </td>
                <td className="p-3.5 text-right text-xs">
                  <p className="text-slate-500">Cost: ₹{(t.financials?.materialCostPrice || 0).toLocaleString('en-IN')}</p>
                  <p className="font-bold text-emerald-700">Sell: ₹{(t.financials?.sellingPrice ?? t.financials?.freightRevenue ?? 0).toLocaleString('en-IN')}</p>
                </td>
                <td className="p-3.5 font-semibold text-xs">
                  <span className={`px-2.5 py-1 rounded-full ${t.status === 'Pending-Approval' ? 'bg-amber-100 text-amber-800' : t.status === 'Delivered' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-50 text-blue-700'}`}>
                    {t.status}
                  </span>
                </td>
                <td className="p-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                  <div className="inline-flex items-center gap-1.5">
                    {t.status === 'Pending-Approval' && (
                      <button onClick={() => handleApproveTrip(t._id)} className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold">
                        ✅ Approve
                      </button>
                    )}
                    {t.status !== 'Delivered' && t.status !== 'Pending-Approval' && (
                      <button onClick={() => handleRequestCamera(t._id)} className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1">
                        <Camera size={12} /> Ask Cam
                      </button>
                    )}
                    <button onClick={() => startEditTrip(t)} className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-lg" title="Edit Trip">
                      <Edit3 size={14} />
                    </button>
                    <button onClick={() => handleDeleteTrip(t._id)} className="text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg" title="Delete Trip">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Trip Cards */}
      <div className="md:hidden space-y-3">
        {trips.map((t) => (
          <div
            key={t._id}
            onClick={() => setActiveTrip(t)}
            className={`bg-white p-4 rounded-xl border shadow-xs space-y-2 text-xs ${activeTrip?._id === t._id ? 'border-blue-500 ring-1 ring-blue-500' : 'border-slate-200'}`}
          >
            <div className="flex justify-between items-start gap-2">
              <div>
                <p className="font-mono font-bold text-blue-700">{t.tripCode}</p>
                <p className="font-bold text-sm text-slate-900">{t.driverName} &bull; {t.vehicle?.registrationNumber}</p>
                <p className="text-slate-600">{t.supplier?.name || t.origin?.name} &rarr; {t.customer?.name || t.destination?.name}</p>
                <p className="text-slate-500">Cost: ₹{(t.financials?.materialCostPrice || 0).toLocaleString('en-IN')} | Sell: ₹{(t.financials?.sellingPrice ?? t.financials?.freightRevenue ?? 0).toLocaleString('en-IN')}</p>
              </div>
              <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold">{t.status}</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" onClick={(e) => e.stopPropagation()}>
              <span className="font-semibold text-slate-700">Camera: {t.sobrietyCheck?.status || 'Pending'}</span>
              <div className="flex gap-1.5">
                {t.status === 'Pending-Approval' && (
                  <button onClick={() => handleApproveTrip(t._id)} className="px-2.5 py-1.5 bg-emerald-600 text-white rounded-lg font-bold">
                    ✅ Approve
                  </button>
                )}
                {t.status !== 'Delivered' && t.status !== 'Pending-Approval' && (
                  <button onClick={() => handleRequestCamera(t._id)} className="px-2.5 py-1.5 bg-slate-900 text-white rounded-lg font-semibold inline-flex items-center gap-1">
                    <Camera size={12} /> Ask Cam
                  </button>
                )}
                <button onClick={() => startEditTrip(t)} className="px-2.5 py-1.5 border rounded-lg text-slate-700 font-semibold inline-flex items-center gap-1">
                  <Edit3 size={12} /> Edit
                </button>
                <button onClick={() => handleDeleteTrip(t._id)} className="text-rose-600 bg-rose-50 p-1.5 rounded-lg">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
