import React, { useState, useEffect, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup } from 'react-leaflet';
import { nodeApi } from '../services/api';
import MapAutoBounds from './MapAutoBounds';
import { Navigation, Gauge, MapPin, Truck, RefreshCw } from 'lucide-react';

export default function TelemetryMap() {
  const [trips, setTrips] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState(null);

  const loadFleetTelemetry = useCallback(async () => {
    try {
      const [tRes, vRes] = await Promise.all([
        nodeApi.get('/trips'),
        nodeApi.get('/vehicles')
      ]);
      const tripList = Array.isArray(tRes.data) ? tRes.data : [];
      const vehList = Array.isArray(vRes.data) ? vRes.data : [];
      setTrips(tripList);
      setVehicles(vehList);
      setSelectedTrip((prev) => {
        if (prev) return tripList.find((t) => t._id === prev._id) || tripList[0] || null;
        return tripList.find((t) => t.status === 'In-Transit') || tripList[0] || null;
      });
    } catch {
      // keep existing state
    }
  }, []);

  useEffect(() => {
    loadFleetTelemetry();
    const poll = setInterval(loadFleetTelemetry, 4000);
    return () => clearInterval(poll);
  }, [loadFleetTelemetry]);

  const activeInTransit = trips.filter((t) => t.status === 'In-Transit');
  const coords = selectedTrip?.routeValidation?.routeCoordinates || [];
  const livePos = selectedTrip?.liveGps?.lat
    ? [selectedTrip.liveGps.lat, selectedTrip.liveGps.lng]
    : vehicles[0]?.currentLocation?.lat
      ? [vehicles[0].currentLocation.lat, vehicles[0].currentLocation.lng]
      : [18.5204, 73.8567];
  const realSpeed = selectedTrip?.liveGps?.gpsPermissionGranted
    ? (selectedTrip.liveGps.speedKmh ?? 0)
    : (selectedTrip?.vehicle?.currentLocation?.speedKmh ?? 0);
  const gpsLive = Boolean(selectedTrip?.liveGps?.gpsPermissionGranted);

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap justify-between items-center gap-3 border-b pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Navigation size={18} className="text-blue-600" /> Live Fleet GPS Telemetry (OpenStreetMap) 🛰️
            </h2>
            <p className="text-xs text-slate-500">
              Tracks every assigned &amp; running truck&apos;s live GPS coordinates, trip progress %, and depot positions from MongoDB.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {trips.length > 0 && (
              <select
                className="border rounded-xl px-3 py-2 text-xs font-semibold bg-slate-50"
                value={selectedTrip?._id || ''}
                onChange={(e) => setSelectedTrip(trips.find((t) => t._id === e.target.value) || null)}
              >
                {trips.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.tripCode} — {t.vehicle?.registrationNumber} ({t.status})
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={loadFleetTelemetry}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1"
            >
              <RefreshCw size={13} /> Refresh
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
          <div className="bg-slate-50 p-3.5 rounded-xl border">
            <span className="text-xs text-slate-500 flex items-center gap-1"><Truck size={12} /> Running Trucks</span>
            <p className="text-lg font-bold text-slate-900 mt-1">{activeInTransit.length} / {vehicles.length} Fleet</p>
          </div>
          <div className="bg-slate-50 p-3.5 rounded-xl border">
            <span className="text-xs text-slate-500 flex items-center gap-1"><MapPin size={12} /> Latitude</span>
            <p className="text-lg font-mono font-bold text-blue-700 mt-1">{Number(livePos[0]).toFixed(4)}° N</p>
          </div>
          <div className="bg-slate-50 p-3.5 rounded-xl border">
            <span className="text-xs text-slate-500 flex items-center gap-1"><MapPin size={12} /> Longitude</span>
            <p className="text-lg font-mono font-bold text-blue-700 mt-1">{Number(livePos[1]).toFixed(4)}° E</p>
          </div>
          <div className="bg-slate-50 p-3.5 rounded-xl border">
            <span className="text-xs text-slate-500 flex items-center gap-1"><Gauge size={12} /> Real Speed &amp; Progress</span>
            <p className="text-lg font-mono font-bold text-emerald-700 mt-1">
              {realSpeed} km/h ({selectedTrip?.liveGps?.progressPercent || 0}%)
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {gpsLive
                ? `Live GPS${selectedTrip?.liveGps?.accuracyMeters ? ` (±${selectedTrip.liveGps.accuracyMeters}m)` : ''} • ${selectedTrip?.liveGps?.updatedAt ? new Date(selectedTrip.liveGps.updatedAt).toLocaleTimeString() : 'Active'}`
                : 'Waiting for Driver GPS Permission'}
            </p>
          </div>
        </div>

        <div className="h-[340px] sm:h-[440px] rounded-xl overflow-hidden border">
          <MapContainer center={livePos} zoom={10} style={{ height: '100%', width: '100%' }}>
            <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <MapAutoBounds positions={coords} center={livePos} />

            {trips.map((t) => {
              const pos = t.liveGps?.lat ? [t.liveGps.lat, t.liveGps.lng] : t.origin?.lat ? [t.origin.lat, t.origin.lng] : null;
              if (!pos) return null;
              return (
                <Marker key={t._id} position={pos}>
                  <Popup>
                    <div className="text-xs space-y-1">
                      <p className="font-bold text-blue-700">{t.tripCode} &bull; {t.vehicle?.registrationNumber}</p>
                      <p>Driver: <b>{t.driverName}</b></p>
                      <p>Status: <b>{t.status}</b> ({t.liveGps?.progressPercent || 0}%)</p>
                      <p>Real Speed: <b>{t.liveGps?.speedKmh ?? 0} km/h</b></p>
                      <p>GPS: <b>{t.liveGps?.gpsPermissionGranted ? 'Live Driver GPS Active' : 'Origin / Depot'}</b></p>
                      <p>{t.origin?.name} &rarr; {t.destination?.name}</p>
                    </div>
                  </Popup>
                </Marker>
              );
            })}

            {trips.length === 0 && vehicles.map((v) => (
              <Marker key={v._id} position={[v.currentLocation?.lat || 18.6298, v.currentLocation?.lng || 73.7997]}>
                <Popup>
                  <div className="text-xs">
                    <p className="font-bold">{v.registrationNumber} ({v.modelName})</p>
                    <p>Status: {v.status} &bull; {v.currentLocation?.address || 'Depot'}</p>
                  </div>
                </Popup>
              </Marker>
            ))}

            {coords.length >= 2 && <Polyline positions={coords} color="#2563eb" weight={5} />}
          </MapContainer>
        </div>
      </div>

      {/* Fleet GPS Status List */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
        <h3 className="font-bold text-sm text-slate-900">All Fleet Vehicles &amp; Live Trip Positions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {vehicles.map((v) => {
            const activeTrip = trips.find((t) => t.vehicle?._id === v._id && t.status !== 'Delivered');
            return (
              <div
                key={v._id}
                onClick={() => activeTrip && setSelectedTrip(activeTrip)}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:border-blue-300 cursor-pointer space-y-1"
              >
                <div className="flex justify-between items-center">
                  <span className="font-mono font-bold text-blue-700">{v.registrationNumber}</span>
                  <span className={`px-2 py-0.5 rounded-full font-semibold ${v.status === 'In-Transit' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>
                    {v.status}
                  </span>
                </div>
                <p className="font-semibold text-slate-800">{v.modelName}</p>
                {activeTrip ? (
                  <p className="text-slate-600">
                    Trip {activeTrip.tripCode} &bull; Driver: <b>{activeTrip.driverName}</b> &bull; {activeTrip.liveGps?.speedKmh ?? 0} km/h ({activeTrip.liveGps?.progressPercent || 0}%)
                    {activeTrip.liveGps?.gpsPermissionGranted ? ' • Live GPS' : ' • Awaiting GPS'}
                  </p>
                ) : (
                  <p className="text-slate-500">
                    {v.currentLocation?.address || 'Depot'} ({Number(v.currentLocation?.lat || 18.6298).toFixed(4)}°, {Number(v.currentLocation?.lng || 73.7997).toFixed(4)}°)
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
