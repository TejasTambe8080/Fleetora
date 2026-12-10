import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup, CircleMarker } from 'react-leaflet';
import { nodeApi } from '../services/api';
import MapAutoBounds from '../components/MapAutoBounds';
import { Navigation, AlertTriangle, CheckCircle, UserCheck, Trash2, AlertCircle, Camera, UserPlus } from 'lucide-react';

const PRESET_CORRIDORS = [
  { label: 'Chaufula → Pimpri (Pune)', originName: 'Chaufula Brick Yard, Pune', originLat: 18.4981, originLng: 74.2815, destName: 'Pimpri Construction Site, Pune', destLat: 18.6298, destLng: 73.7997 },
  { label: 'Chakan → Navi Mumbai (JNPT)', originName: 'Chakan Industrial Hub, Pune', originLat: 18.7606, originLng: 73.8636, destName: 'JNPT Port Gate, Navi Mumbai', destLat: 18.9498, destLng: 72.9511 },
  { label: 'Nashik → Thane Logistics Park', originName: 'Ambad MIDC, Nashik', originLat: 19.9585, originLng: 73.7393, destName: 'Bhiwandi Logistics Park, Thane', destLat: 19.2813, destLng: 73.0483 }
];

export default function RoutePlanner() {
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [trips, setTrips] = useState([]);
  const [activeTrip, setActiveTrip] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', email: '', address: '' });

  const [form, setForm] = useState({
    driverId: '',
    vehicleId: '',
    customerId: '',
    originName: 'Chaufula Brick Yard, Pune',
    originLat: 18.4981,
    originLng: 74.2815,
    destName: 'Pimpri Construction Site, Pune',
    destLat: 18.6298,
    destLng: 73.7997,
    cargoDescription: 'Red Clay Bricks (4000 Units)',
    cargoWeightTons: 12,
    freightRevenue: 18000,
    driverEarning: 2200,
    tollAndMiscCost: 1200
  });

  const loadAll = async () => {
    try {
      setError('');
      const [vRes, dRes, cRes, tRes] = await Promise.all([
        nodeApi.get('/vehicles'),
        nodeApi.get('/drivers'),
        nodeApi.get('/parties?partyType=Customer'),
        nodeApi.get('/trips')
      ]);
      setVehicles(vRes.data);
      setDrivers(dRes.data);
      setCustomers(cRes.data);
      setTrips(tRes.data);
      if (vRes.data.length > 0 && !form.vehicleId) {
        setForm((f) => ({ ...f, vehicleId: vRes.data[0]._id }));
      }
      if (dRes.data.length > 0 && !form.driverId) {
        setForm((f) => ({ ...f, driverId: dRes.data[0]._id }));
      }
      if (!activeTrip && tRes.data.length > 0) {
        setActiveTrip(tRes.data[0]);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load routing data.');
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

  const handleQuickAddCustomer = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const { data } = await nodeApi.post('/parties', {
        ...newCustomer,
        partyType: 'Customer'
      });
      setCustomers((prev) => [data, ...prev]);
      setForm((f) => ({ ...f, customerId: data._id }));
      setNewCustomer({ name: '', phone: '', email: '', address: '' });
      setShowNewCustomer(false);
      setNotice(`Added new customer: ${data.name}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add customer.');
    }
  };

  const handleOptimize = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      const { data } = await nodeApi.post('/trips/optimize', {
        driverId: form.driverId,
        vehicleId: form.vehicleId,
        customerId: form.customerId || undefined,
        origin: { name: form.originName, lat: Number(form.originLat), lng: Number(form.originLng) },
        destination: { name: form.destName, lat: Number(form.destLat), lng: Number(form.destLng) },
        cargoDescription: form.cargoDescription,
        cargoWeightTons: Number(form.cargoWeightTons),
        freightRevenue: Number(form.freightRevenue),
        driverEarning: Number(form.driverEarning),
        tollAndMiscCost: Number(form.tollAndMiscCost)
      });
      setActiveTrip(data);
      setNotice(`Assigned ${data.tripCode} to ${data.driverName} and sent email + portal notification.`);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to assign trip.');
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
          <h2 className="text-base font-bold flex items-center gap-2 text-slate-900">
            <Navigation size={18} className="text-blue-600" /> Give Trip to Driver &amp; Check Route 🗺️
          </h2>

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

          <form onSubmit={handleOptimize} className="space-y-3 text-sm">
            <div>
              <label className="text-xs font-semibold text-slate-500">Your Driver (Invited by You)</label>
              <select
                required
                className="border p-2.5 rounded-lg w-full mt-1 bg-white"
                value={form.driverId}
                onChange={(e) => setForm({ ...form, driverId: e.target.value })}
              >
                <option value="">-- Choose Your Driver --</option>
                {drivers.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name} ({d.email})
                  </option>
                ))}
              </select>
              {drivers.length === 0 && (
                <p className="text-[11px] text-amber-700 mt-1">No drivers yet—create one in <b>My Drivers</b> first.</p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-500">Your Truck (Height / Length / Load)</label>
              <select
                required
                className="border p-2.5 rounded-lg w-full mt-1 bg-white"
                value={form.vehicleId}
                onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}
              >
                <option value="">-- Choose Truck --</option>
                {vehicles.map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.registrationNumber} — H:{v.dimensions.heightMeters}m | L:{v.dimensions.lengthMeters}m | Max:{v.weightSpecs.maxPayloadTons}T
                  </option>
                ))}
              </select>
              {selectedVehicle && (
                <p className="text-[11px] text-slate-500 mt-1">
                  Checked: Height <b>{selectedVehicle.dimensions.heightMeters}m</b> &bull; Length <b>{selectedVehicle.dimensions.lengthMeters}m</b>
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-500">Customer (Existing or New)</label>
                <button
                  type="button"
                  onClick={() => setShowNewCustomer((s) => !s)}
                  className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1"
                >
                  <UserPlus size={12} /> {showNewCustomer ? 'Close' : '+ New Customer'}
                </button>
              </div>
              <select className="border p-2.5 rounded-lg w-full mt-1 bg-white" value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>
                <option value="">-- Select Existing Customer --</option>
                {customers.map((c) => <option key={c._id} value={c._id}>{c.name} ({c.phone})</option>)}
              </select>
            </div>

            {showNewCustomer && (
              <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl space-y-2 text-xs">
                <p className="font-bold text-blue-900">Quick Add New Customer</p>
                <input placeholder="Customer Name" className="border bg-white p-2 rounded-lg w-full" value={newCustomer.name} onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })} />
                <div className="grid grid-cols-2 gap-2">
                  <input placeholder="Phone" className="border bg-white p-2 rounded-lg" value={newCustomer.phone} onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })} />
                  <input placeholder="Email (Optional)" className="border bg-white p-2 rounded-lg" value={newCustomer.email} onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })} />
                </div>
                <input placeholder="Site / Delivery Address" className="border bg-white p-2 rounded-lg w-full" value={newCustomer.address} onChange={(e) => setNewCustomer({ ...newCustomer, address: e.target.value })} />
                <button type="button" onClick={handleQuickAddCustomer} className="w-full py-2 bg-blue-600 text-white rounded-lg font-bold">
                  Save &amp; Select Customer
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <input required placeholder="Start Location" className="border p-2 rounded-lg col-span-2" value={form.originName} onChange={(e) => setForm({ ...form, originName: e.target.value })} />
              <input type="number" step="any" required placeholder="Origin Lat" className="border p-2 rounded-lg" value={form.originLat} onChange={(e) => setForm({ ...form, originLat: e.target.value })} />
              <input type="number" step="any" required placeholder="Origin Lng" className="border p-2 rounded-lg" value={form.originLng} onChange={(e) => setForm({ ...form, originLng: e.target.value })} />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input required placeholder="Drop Location" className="border p-2 rounded-lg col-span-2" value={form.destName} onChange={(e) => setForm({ ...form, destName: e.target.value })} />
              <input type="number" step="any" required placeholder="Dest Lat" className="border p-2 rounded-lg" value={form.destLat} onChange={(e) => setForm({ ...form, destLat: e.target.value })} />
              <input type="number" step="any" required placeholder="Dest Lng" className="border p-2 rounded-lg" value={form.destLng} onChange={(e) => setForm({ ...form, destLng: e.target.value })} />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input placeholder="Cargo / Material" className="border p-2 rounded-lg col-span-2" value={form.cargoDescription} onChange={(e) => setForm({ ...form, cargoDescription: e.target.value })} />
              <div>
                <label className="text-[11px] text-slate-500">Cargo (Tons)</label>
                <input type="number" step="0.5" min="0.5" className="border p-2 rounded-lg w-full" value={form.cargoWeightTons} onChange={(e) => setForm({ ...form, cargoWeightTons: e.target.value })} />
              </div>
              <div>
                <label className="text-[11px] text-slate-500">Trip Income (₹)</label>
                <input type="number" min="0" className="border p-2 rounded-lg w-full" value={form.freightRevenue} onChange={(e) => setForm({ ...form, freightRevenue: e.target.value })} />
              </div>
              <div>
                <label className="text-[11px] text-slate-500">Driver Pay (₹)</label>
                <input type="number" min="0" className="border p-2 rounded-lg w-full" value={form.driverEarning} onChange={(e) => setForm({ ...form, driverEarning: e.target.value })} />
              </div>
              <div>
                <label className="text-[11px] text-slate-500">Toll Est (₹)</label>
                <input type="number" min="0" className="border p-2 rounded-lg w-full" value={form.tollAndMiscCost} onChange={(e) => setForm({ ...form, tollAndMiscCost: e.target.value })} />
              </div>
            </div>

            <button
              disabled={submitting}
              className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-bold hover:bg-blue-700 flex items-center justify-center gap-1.5 transition"
            >
              <UserCheck size={16} /> {submitting ? 'Checking Map Route...' : 'Assign Trip & Notify Driver'}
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
                <p>Distance: <b>{activeTrip.distanceKm} km</b></p>
                <p>Driver Pay: <b>₹{(activeTrip.financials?.driverEarning || 0).toLocaleString('en-IN')}</b></p>
                <p>Fuel Est: <b>{activeTrip.financials.predictedFuelLiters} L</b></p>
                <p>Net Profit: <b className="text-emerald-700">₹{activeTrip.financials.estimatedNetProfit.toLocaleString('en-IN')}</b></p>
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
                    <Popup><b>Origin:</b> {activeTrip.origin.name}</Popup>
                  </Marker>
                  <Marker position={[activeTrip.destination.lat, activeTrip.destination.lng]}>
                    <Popup><b>Destination:</b> {activeTrip.destination.name}</Popup>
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
        <div className="p-4 border-b font-bold text-slate-900 text-sm">All Assigned Trips (Click a row to see on map)</div>
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-600">
            <tr>
              <th className="p-3.5">Trip Code</th>
              <th className="p-3.5">Driver &amp; Customer</th>
              <th className="p-3.5">Vehicle</th>
              <th className="p-3.5">Camera AI</th>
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
                  <p className="font-bold text-slate-900">{t.driverName}</p>
                  {t.customer?.name && <p className="text-slate-500">Customer: {t.customer.name}</p>}
                </td>
                <td className="p-3.5">{t.vehicle?.registrationNumber}</td>
                <td className="p-3.5 text-xs">
                  <span className="font-semibold">{t.sobrietyCheck?.status}</span>
                  {t.sobrietyCheck?.facialExpression && t.sobrietyCheck.facialExpression !== 'Not Scanned' && (
                    <span className="text-slate-500"> &bull; {t.sobrietyCheck.facialExpression}</span>
                  )}
                </td>
                <td className="p-3.5 font-semibold text-xs">
                  <span className={`px-2.5 py-1 rounded-full ${t.status === 'Pending-Approval' ? 'bg-amber-100 text-amber-800' : t.status === 'Delivered' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-50 text-blue-700'}`}>
                    {t.status}
                  </span>
                </td>
                <td className="p-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                  <div className="inline-flex items-center gap-1.5">
                    {t.status === 'Pending-Approval' && (
                      <button
                        onClick={() => handleApproveTrip(t._id)}
                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold"
                      >
                        ✅ Approve Trip
                      </button>
                    )}
                    {t.status !== 'Delivered' && t.status !== 'Pending-Approval' && (
                      <button
                        onClick={() => handleRequestCamera(t._id)}
                        className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Camera size={12} /> Ask Cam
                      </button>
                    )}
                    <button onClick={() => handleDeleteTrip(t._id)} className="text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg">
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
                <p className="text-slate-500">{t.origin?.name} &rarr; {t.destination?.name}</p>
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
