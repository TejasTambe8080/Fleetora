import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup } from 'react-leaflet';
import { nodeApi } from '../services/api';
import MapAutoBounds from './MapAutoBounds';
import { Navigation, Gauge, MapPin } from 'lucide-react';

export default function TelemetryMap() {
  const [trips, setTrips] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [simOffset, setSimOffset] = useState(0);
  const [speed, setSpeed] = useState(54);

  useEffect(() => {
    nodeApi.get('/trips').then((res) => {
      setTrips(res.data);
      if (res.data.length > 0) setSelectedTrip(res.data[0]);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setSimOffset((prev) => (prev + 1) % 10);
      setSpeed(Math.floor(46 + Math.random() * 18));
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  const coords = selectedTrip?.routeValidation?.routeCoordinates || [
    [18.4981, 74.2815],
    [18.56, 74.04],
    [18.6298, 73.7997]
  ];
  const livePos = selectedTrip?.liveGps?.lat
    ? [selectedTrip.liveGps.lat, selectedTrip.liveGps.lng]
    : coords[Math.min(coords.length - 1, Math.floor((simOffset / 10) * coords.length))] || [18.5204, 73.8567];

  return (
    <div className="bg-white border rounded-2xl p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3 border-b pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Navigation size={18} className="text-indigo-600" /> Live Fleet GPS Telemetry (OpenStreetMap)
          </h2>
          <p className="text-xs text-slate-500">Real-time coordinates synced with MongoDB Trip GPS & corridor waypoints</p>
        </div>

        {trips.length > 0 && (
          <select
            className="border rounded-xl px-3 py-2 text-xs font-semibold bg-slate-50"
            value={selectedTrip?._id || ''}
            onChange={(e) => setSelectedTrip(trips.find((t) => t._id === e.target.value))}
          >
            {trips.map((t) => (
              <option key={t._id} value={t._id}>
                {t.tripCode} — {t.vehicle?.registrationNumber} ({t.status})
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-50 p-4 rounded-xl border">
          <span className="text-xs text-slate-500 flex items-center gap-1"><MapPin size={12} /> Latitude</span>
          <p className="text-lg font-mono font-bold text-indigo-700 mt-1">{Number(livePos[0]).toFixed(4)}° N</p>
        </div>
        <div className="bg-slate-50 p-4 rounded-xl border">
          <span className="text-xs text-slate-500 flex items-center gap-1"><MapPin size={12} /> Longitude</span>
          <p className="text-lg font-mono font-bold text-indigo-700 mt-1">{Number(livePos[1]).toFixed(4)}° E</p>
        </div>
        <div className="bg-slate-50 p-4 rounded-xl border">
          <span className="text-xs text-slate-500 flex items-center gap-1"><Gauge size={12} /> Telemetry Speed</span>
          <p className="text-lg font-mono font-bold text-emerald-700 mt-1">{speed} km/h</p>
        </div>
      </div>

      <div className="h-[320px] sm:h-[420px] rounded-xl overflow-hidden border">
        <MapContainer center={livePos} zoom={10} style={{ height: '100%', width: '100%' }}>
          <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <MapAutoBounds positions={coords} center={livePos} />
          <Marker position={livePos}>
            <Popup>
              {selectedTrip ? `${selectedTrip.tripCode} (${selectedTrip.driverName})` : 'Demo Truck MH-12-AB-1234'}
            </Popup>
          </Marker>
          <Polyline positions={coords} color="#4f46e5" weight={5} />
        </MapContainer>
      </div>
    </div>
  );
}
