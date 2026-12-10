import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup, CircleMarker } from 'react-leaflet';
import { nodeApi } from '../services/api';
import MapAutoBounds from '../components/MapAutoBounds';
import {
  Camera,
  ShieldCheck,
  ShieldAlert,
  Play,
  CheckCircle2,
  Truck,
  MapPin,
  Navigation2,
  Video,
  Smile,
  Eye,
  AlertCircle,
  Ruler,
  Weight,
  AlertTriangle,
  History,
  IndianRupee
} from 'lucide-react';

export default function DriverPortal({ user }) {
  const [trips, setTrips] = useState([]);
  const [selectedTripId, setSelectedTripId] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [gpsTracking, setGpsTracking] = useState(false);
  const [gpsSyncing, setGpsSyncing] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [gpsStatusText, setGpsStatusText] = useState('');
  const [error, setError] = useState('');

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const canvasRef = useRef(null);
  const watchIdRef = useRef(null);
  const streamIntervalRef = useRef(null);
  const lastGpsSentAtRef = useRef(0);

  const loadTrips = useCallback(async () => {
    try {
      const { data } = await nodeApi.get('/trips');
      const list = Array.isArray(data) ? data : [];
      setTrips(list);
      setSelectedTripId((prev) => prev || (list[0]?._id || ''));
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load assigned trips.');
    }
  }, []);

  useEffect(() => {
    loadTrips();
    const timer = setInterval(loadTrips, 6000);
    return () => clearInterval(timer);
  }, [loadTrips]);

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraOpen]);

  useEffect(() => {
    return () => {
      if (streamIntervalRef.current) clearInterval(streamIntervalRef.current);
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      streamRef.current?.getTracks?.().forEach((t) => t.stop());
    };
  }, []);

  const currentTrip = trips.find((t) => t._id === selectedTripId) || trips[0];
  const completedTrips = trips.filter((t) => t.status === 'Delivered');
  const pendingApprovalTrips = trips.filter((t) => t.status === 'Pending-Approval');
  const totalDriverEarnings = completedTrips.reduce((sum, t) => sum + (t.financials?.driverEarning || 0), 0);

  const sendLiveFrameToOwner = useCallback(async (tripId) => {
    if (!videoRef.current || !canvasRef.current || !tripId) return;
    if (videoRef.current.readyState < 2 || !videoRef.current.videoWidth || !videoRef.current.videoHeight) return;
    try {
      const vw = videoRef.current.videoWidth;
      const vh = videoRef.current.videoHeight;
      const targetW = 360;
      const targetH = Math.max(180, Math.round((vh / vw) * targetW));
      const canvas = canvasRef.current;
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(videoRef.current, 0, 0, targetW, targetH);
      const frame = canvas.toDataURL('image/jpeg', 0.7);
      await nodeApi.post(`/trips/${tripId}/live-frame`, { frame, active: true });
    } catch {
      // ignore transient frame drop
    }
  }, []);

  const stopWebcam = useCallback(async () => {
    if (streamIntervalRef.current) {
      clearInterval(streamIntervalRef.current);
      streamIntervalRef.current = null;
    }
    streamRef.current?.getTracks?.().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOpen(false);
    if (currentTrip?._id) {
      nodeApi.post(`/trips/${currentTrip._id}/live-frame`, { active: false }).catch(() => {});
    }
  }, [currentTrip?._id]);

  const startWebcam = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera is not supported in this browser. Please upload a driver photo instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false
      });
      streamRef.current = stream;
      setCameraOpen(true);
      if (streamIntervalRef.current) clearInterval(streamIntervalRef.current);
      streamIntervalRef.current = setInterval(() => {
        if (currentTrip?._id) sendLiveFrameToOwner(currentTrip._id);
      }, 1200);
      setTimeout(() => {
        if (currentTrip?._id) sendLiveFrameToOwner(currentTrip._id);
      }, 450);
    } catch {
      setError('Camera permission denied or no webcam found. You can upload a photo file instead.');
      setCameraOpen(false);
    }
  };

  const runLiveVideoBurstCheck = async () => {
    if (!videoRef.current || !canvasRef.current || !currentTrip) return;
    if (videoRef.current.readyState < 2 || !videoRef.current.videoWidth || !videoRef.current.videoHeight) {
      setError('Camera is still warming up. Wait 1 second and try again.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const vw = videoRef.current.videoWidth;
      const vh = videoRef.current.videoHeight;
      const targetW = Math.min(640, vw);
      const targetH = Math.max(240, Math.round((vh / vw) * targetW));
      const canvas = canvasRef.current;
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      const frames = [];
      const totalFrames = 8;

      for (let i = 0; i < totalFrames; i++) {
        ctx.drawImage(videoRef.current, 0, 0, targetW, targetH);
        const snap = canvas.toDataURL('image/jpeg', 0.88);
        frames.push(snap);
        if (i === totalFrames - 1) setPreviewUrl(snap);
        if (i < totalFrames - 1) await new Promise((r) => setTimeout(r, 300));
      }

      await nodeApi.post(`/trips/${currentTrip._id}/verify-driver`, { frames });
      await stopWebcam();
      await loadTrips();
    } catch (err) {
      setError(err.response?.data?.error || 'Live video verification failed. Ensure AI service is running.');
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleVerifyUploadedPhoto = async (e) => {
    e.preventDefault();
    if (!photoFile || !currentTrip) return;
    setLoading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('photo', photoFile);
      await nodeApi.post(`/trips/${currentTrip._id}/verify-driver`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      await loadTrips();
    } catch (err) {
      setError(err.response?.data?.error || 'Photo check failed. Ensure AI service is running.');
    } finally {
      setLoading(false);
    }
  };

  const pushRealPositionToDb = useCallback(async (tripId, position) => {
    if (!tripId || !position?.coords) return;
    const { latitude, longitude, speed, accuracy, heading } = position.coords;
    const speedKmh = speed !== null && speed !== undefined && Number.isFinite(speed)
      ? Math.max(0, Math.round(speed * 3.6 * 10) / 10)
      : undefined;

    setGpsSyncing(true);
    setGpsError('');
    try {
      await nodeApi.patch(`/trips/${tripId}/gps`, {
        lat: latitude,
        lng: longitude,
        speedKmh,
        accuracyMeters: accuracy,
        heading,
        source: 'driver-gps'
      });
      setGpsStatusText(`Live GPS synced (${latitude.toFixed(5)}°, ${longitude.toFixed(5)}°)`);
      await loadTrips();
    } catch (err) {
      setGpsError(err.response?.data?.error || 'Failed to save live GPS location.');
    } finally {
      setGpsSyncing(false);
    }
  }, [loadTrips]);

  const stopLiveGpsSharing = useCallback(() => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setGpsTracking(false);
    setGpsStatusText('Live GPS sharing paused');
  }, []);

  const startLiveGpsSharing = useCallback((tripId = currentTrip?._id) => {
    if (!tripId) return;
    setGpsError('');
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser or device.');
      return;
    }

    setGpsSyncing(true);
    setGpsStatusText('Requesting browser GPS permission...');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        lastGpsSentAtRef.current = Date.now();
        await pushRealPositionToDb(tripId, pos);
        setGpsTracking(true);

        if (watchIdRef.current !== null) {
          navigator.geolocation.clearWatch(watchIdRef.current);
        }
        watchIdRef.current = navigator.geolocation.watchPosition(
          (watchPos) => {
            const now = Date.now();
            if (now - lastGpsSentAtRef.current >= 4000) {
              lastGpsSentAtRef.current = now;
              pushRealPositionToDb(tripId, watchPos);
            }
          },
          (watchErr) => {
            setGpsError(`GPS signal warning: ${watchErr.message}`);
          },
          { enableHighAccuracy: true, maximumAge: 3000, timeout: 15000 }
        );
      },
      (err) => {
        setGpsSyncing(false);
        setGpsTracking(false);
        setGpsError(
          err.code === 1
            ? 'GPS Permission Denied: Please allow Location access in your browser so the Owner can see real truck location & speed.'
            : `Unable to read real GPS location (${err.message}).`
        );
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  }, [currentTrip?._id, pushRealPositionToDb]);

  const updateTripStatus = async (status) => {
    if (!currentTrip) return;
    setError('');
    try {
      await nodeApi.patch(`/trips/${currentTrip._id}/status`, { status });
      if (status === 'In-Transit') {
        startLiveGpsSharing(currentTrip._id);
      } else if (status === 'Pending-Approval' || status === 'Delivered') {
        stopLiveGpsSharing();
      }
      await loadTrips();
    } catch (err) {
      setError(err.response?.data?.error || 'You must pass the camera sobriety check before starting.');
    }
  };

  if (trips.length === 0) {
    return (
      <div className="bg-white p-8 sm:p-10 rounded-2xl border border-slate-200 text-center space-y-2 shadow-xs">
        <Truck size={40} className="mx-auto text-blue-600" />
        <h2 className="text-lg font-bold">Welcome {user?.name} — No Trips Assigned Yet</h2>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          When your Business Owner assigns a trip to you, it will appear here automatically with your truck details, map route, road height warnings, and camera check.
        </p>
      </div>
    );
  }

  const liveMarkerPos = currentTrip?.liveGps?.lat
    ? [currentTrip.liveGps.lat, currentTrip.liveGps.lng]
    : [currentTrip.origin.lat, currentTrip.origin.lng];
  const routeCoords = currentTrip?.routeValidation?.routeCoordinates || [];
  const restrictedZones = currentTrip?.routeValidation?.restrictedZones || [];
  const roadStatus = currentTrip?.routeValidation?.roadStatus || 'ROAD_OK';
  const pastHistory = Array.isArray(currentTrip?.sobrietyHistory) ? currentTrip.sobrietyHistory : [];

  return (
    <div className="space-y-5">
      {/* Driver Earnings & Completed Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-bold uppercase text-slate-500">Total Trips Assigned</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{trips.length}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-bold uppercase text-slate-500">Approved Completed Trips ✅</p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">
            {completedTrips.length} <span className="text-xs text-amber-600 font-semibold">({pendingApprovalTrips.length} waiting approval)</span>
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1">
            <IndianRupee size={13} className="text-emerald-600" /> My Approved Earnings 💵
          </p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">₹{totalDriverEarnings.toLocaleString('en-IN')}</p>
        </div>
      </div>

      {currentTrip?.cameraRequest?.pending && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-3">
          <span>📸 Owner requested a live camera check for trip {currentTrip.tripCode}. Open your camera to confirm you are sober and alert.</span>
          {!cameraOpen && (
            <button onClick={startWebcam} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold">
              Open Camera Now
            </button>
          )}
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
          <AlertCircle size={15} /> {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-4">
          {/* Assigned Task & Vehicle Specs */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
            <label className="text-xs font-bold uppercase text-slate-500">Select Assigned Trip</label>
            <select
              className="w-full border p-2.5 rounded-lg text-sm font-semibold bg-white"
              value={currentTrip?._id || ''}
              onChange={(e) => {
                setSelectedTripId(e.target.value);
                setPhotoFile(null);
                setPreviewUrl('');
              }}
            >
              {trips.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.tripCode} — {t.origin?.name} ({t.status})
                </option>
              ))}
            </select>

            {currentTrip && (
              <div className="bg-slate-50 p-3.5 rounded-xl text-xs space-y-2 border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                    <Truck size={15} className="text-blue-600" /> {currentTrip.vehicle?.registrationNumber}
                  </span>
                  <span className={`px-2 py-0.5 rounded font-bold ${currentTrip.status === 'Delivered' ? 'bg-emerald-100 text-emerald-800' : currentTrip.status === 'Pending-Approval' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}`}>
                    {currentTrip.status}
                  </span>
                </div>
                <p className="text-slate-600 font-medium">{currentTrip.vehicle?.modelName} ({currentTrip.vehicle?.vehicleType})</p>
                <div className="grid grid-cols-2 gap-1.5 bg-white p-2 rounded-lg border text-[11px]">
                  <span className="flex items-center gap-1">
                    <Ruler size={12} className="text-slate-400" />
                    H: <b>{currentTrip.vehicle?.dimensions?.heightMeters}m</b> | Len: <b>{currentTrip.vehicle?.dimensions?.lengthMeters}m</b>
                  </span>
                  <span className="flex items-center gap-1">
                    <Weight size={12} className="text-slate-400" />
                    Load: <b>{currentTrip.cargoWeightTons}T</b> / {currentTrip.vehicle?.weightSpecs?.maxPayloadTons}T
                  </span>
                </div>
                <p>Pickup: <b>{currentTrip.origin?.name}</b></p>
                <p>Drop: <b>{currentTrip.destination?.name}</b></p>
                <p>Trip Pay: <b className="text-emerald-700">₹{(currentTrip.financials?.driverEarning || 0).toLocaleString('en-IN')}</b></p>
              </div>
            )}
          </div>

          {/* Step 1: Live Camera Check */}
          {currentTrip && (
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3.5">
              <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                <Camera size={17} className="text-blue-600" /> Step 1: Camera Check (Sober &amp; Alert)
              </h3>
              <p className="text-xs text-slate-500">
                Open your live camera (or upload a photo). AI checks your face, eyes, and past history and sends the result to your Owner.
              </p>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={cameraOpen ? stopWebcam : startWebcam}
                  className="bg-slate-900 text-white py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-slate-800"
                >
                  <Video size={14} /> {cameraOpen ? 'Close Camera' : 'Open Camera'}
                </button>
                <label className="bg-blue-50 text-blue-700 py-2.5 rounded-lg text-xs font-bold text-center cursor-pointer hover:bg-blue-100 flex items-center justify-center">
                  Upload Photo
                  <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
                </label>
              </div>

              {cameraOpen && (
                <div className="space-y-2 text-center">
                  <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold text-rose-600 bg-rose-50 py-1 px-2 rounded-lg border border-rose-200">
                    <span className="w-2 h-2 rounded-full bg-rose-600 animate-pulse" />
                    LIVE STREAMING CAMERA TO OWNER &bull; Keep Both Eyes Open
                  </div>
                  <video ref={videoRef} autoPlay playsInline muted className="w-full aspect-video rounded-lg border bg-black object-cover" />
                  <button
                    type="button"
                    disabled={loading}
                    onClick={runLiveVideoBurstCheck}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg text-xs font-bold"
                  >
                    {loading ? 'Capturing 8 Frames & Running AI...' : 'Capture Photos & Run AI Safety Check'}
                  </button>
                </div>
              )}
              <canvas ref={canvasRef} className="hidden" />

              {previewUrl && (
                <img src={previewUrl} alt="Driver Preview" className="w-28 h-28 object-cover rounded-xl border mx-auto" />
              )}

              {photoFile && !cameraOpen && (
                <button
                  onClick={handleVerifyUploadedPhoto}
                  disabled={loading}
                  className="w-full bg-blue-600 disabled:bg-slate-300 text-white py-2.5 rounded-lg text-xs font-bold hover:bg-blue-700 transition"
                >
                  {loading ? 'Checking Photo...' : 'Check Photo & Send Result'}
                </button>
              )}

              {currentTrip.sobrietyCheck?.status !== 'Pending' && (
                <div
                  className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                    currentTrip.sobrietyCheck.status === 'Sober'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-rose-50 border-rose-200 text-rose-950'
                  }`}
                >
                  <p className="font-bold text-sm flex items-center gap-1.5">
                    {currentTrip.sobrietyCheck.status === 'Sober' ? (
                      <>
                        <ShieldCheck size={18} className="text-emerald-600" /> FIT TO DRIVE / SOBER ({Math.round((currentTrip.sobrietyCheck.confidence || 0) * 100)}%)
                      </>
                    ) : (
                      <>
                        <ShieldAlert size={18} className="text-rose-600" /> NOT FIT TO DRIVE ({Math.round((currentTrip.sobrietyCheck.confidence || 0) * 100)}%)
                      </>
                    )}
                  </p>
                  <p>{currentTrip.sobrietyCheck.remarks}</p>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className="bg-white/90 p-2 rounded border">
                      <span className="text-slate-500 flex items-center gap-1"><Smile size={12} /> Expression</span>
                      <p className="font-bold">{currentTrip.sobrietyCheck.facialExpression || 'N/A'}</p>
                    </div>
                    <div className="bg-white/90 p-2 rounded border">
                      <span className="text-slate-500 flex items-center gap-1"><Eye size={12} /> Face / Eyes</span>
                      <p className="font-bold">{currentTrip.sobrietyCheck.faceDetected ? `OK (${currentTrip.sobrietyCheck.eyesDetected} eyes)` : 'Not Found'}</p>
                    </div>
                  </div>
                </div>
              )}

              {pastHistory.length > 0 && (
                <div className="pt-1 space-y-1">
                  <p className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1">
                    <History size={12} /> Past Checks ({pastHistory.length})
                  </p>
                  <div className="max-h-20 overflow-y-auto space-y-1">
                    {pastHistory.slice(0, 3).map((h, idx) => (
                      <div key={idx} className="text-[11px] flex justify-between bg-slate-50 px-2 py-1 rounded border">
                        <span className={h.status === 'Sober' ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>
                          {h.status} &bull; {h.facialExpression}
                        </span>
                        <span className="text-slate-400">{new Date(h.checkedAt).toLocaleTimeString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 2: Start & Submit for Approval */}
              <div className="pt-2 border-t space-y-2">
                <p className="text-xs font-bold uppercase text-slate-500">Step 2: Start &amp; Finish Trip</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => updateTripStatus('In-Transit')}
                    disabled={currentTrip.sobrietyCheck?.status !== 'Sober' || currentTrip.status !== 'Assigned'}
                    className="flex items-center justify-center gap-1.5 bg-emerald-600 disabled:bg-slate-200 disabled:text-slate-400 text-white py-2.5 rounded-lg text-xs font-bold"
                  >
                    <Play size={14} /> Start Trip
                  </button>
                  <button
                    onClick={() => updateTripStatus('Pending-Approval')}
                    disabled={currentTrip.status !== 'In-Transit'}
                    className="flex items-center justify-center gap-1.5 bg-slate-900 disabled:bg-slate-200 disabled:text-slate-400 text-white py-2.5 rounded-lg text-xs font-bold"
                  >
                    <CheckCircle2 size={14} /> Finish &amp; Request Approval
                  </button>
                </div>

                {currentTrip.status === 'Pending-Approval' && (
                  <p className="text-xs text-amber-800 bg-amber-50 p-2.5 rounded-lg border border-amber-200 font-medium">
                    ⏳ Delivery submitted! Waiting for Business Owner to approve and mark complete.
                  </p>
                )}

                {currentTrip.status === 'In-Transit' && (
                  <div className="space-y-2 pt-1">
                    <div className="grid grid-cols-1 gap-2">
                      <button
                        type="button"
                        onClick={gpsTracking ? stopLiveGpsSharing : () => startLiveGpsSharing(currentTrip._id)}
                        disabled={gpsSyncing}
                        className={`w-full py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border ${
                          gpsTracking
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                            : 'bg-blue-600 text-white border-blue-600 hover:bg-blue-700'
                        }`}
                      >
                        <Navigation2 size={14} />
                        {gpsTracking
                          ? `Live GPS Sharing ON (${currentTrip.liveGps?.speedKmh ?? 0} km/h) — Click to Pause`
                          : 'Allow GPS & Share Real Location'}
                      </button>
                    </div>
                    {gpsStatusText && (
                      <p className="text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-1.5 rounded-lg border border-emerald-200 font-medium">
                        {gpsStatusText} &bull; Speed: <b>{currentTrip.liveGps?.speedKmh ?? 0} km/h</b>
                        {currentTrip.liveGps?.accuracyMeters ? ` (±${currentTrip.liveGps.accuracyMeters}m)` : ''}
                      </p>
                    )}
                    {gpsError && (
                      <p className="text-[11px] text-rose-700 bg-rose-50 px-2.5 py-1.5 rounded-lg border border-rose-200 font-medium">
                        {gpsError}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* OSM Vehicle Route & Road Restriction Information */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
          <div className="p-4 border-b flex flex-wrap justify-between items-center gap-2 bg-slate-50">
            <span className="font-bold text-sm flex items-center gap-1.5">
              <MapPin size={16} className="text-blue-600" /> Truck Route on Map &amp; Road Check
            </span>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`px-2.5 py-0.5 rounded-full font-bold ${
                  roadStatus === 'ROAD_OK'
                    ? 'bg-emerald-100 text-emerald-800'
                    : roadStatus === 'CAUTION_BYPASS'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-rose-100 text-rose-800'
                }`}
              >
                {roadStatus === 'ROAD_OK' ? 'Road is Clear' : roadStatus === 'CAUTION_BYPASS' ? 'Bypass Route Used (Bridge / Turn Limit)' : 'Overload Warning'}
              </span>
              <span className="text-slate-600">
                <b>{currentTrip?.distanceKm} km</b> &bull; <b>{currentTrip?.grossVehicleWeightTons}T</b>
              </span>
            </div>
          </div>

          <div className="px-4 py-3 bg-slate-50 border-b text-xs space-y-1.5">
            <p className="font-bold text-slate-800">
              Route Info: {currentTrip?.routeValidation?.corridorName || 'Standard Highway Corridor'}
            </p>
            {currentTrip?.routeValidation?.warnings?.length > 0 ? (
              <div className="space-y-1">
                {currentTrip.routeValidation.warnings.map((w, i) => (
                  <p key={i} className="text-amber-900 bg-amber-50 border border-amber-200 px-2.5 py-1.5 rounded-lg flex items-start gap-1.5">
                    <AlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-600" />
                    <span>{w}</span>
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-emerald-700">No height, railway bridge, or weight restrictions found for this truck.</p>
            )}
          </div>

          <div className="flex-1 min-h-[380px] lg:min-h-[500px]">
            {currentTrip && (
              <MapContainer center={liveMarkerPos} zoom={10} style={{ height: '100%', minHeight: '380px', width: '100%' }}>
                <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <MapAutoBounds positions={routeCoords} center={liveMarkerPos} />
                <Marker position={[currentTrip.origin.lat, currentTrip.origin.lng]}>
                  <Popup>Start: {currentTrip.origin.name}</Popup>
                </Marker>
                <Marker position={[currentTrip.destination.lat, currentTrip.destination.lng]}>
                  <Popup>Drop: {currentTrip.destination.name}</Popup>
                </Marker>
                <Marker position={liveMarkerPos}>
                  <Popup>Truck GPS ({currentTrip.liveGps?.progressPercent || 0}%)</Popup>
                </Marker>
                {restrictedZones.map((zone, idx) => (
                  <CircleMarker
                    key={idx}
                    center={[zone.lat, zone.lng]}
                    radius={10}
                    pathOptions={{ color: '#b45309', fillColor: '#f59e0b', fillOpacity: 0.75 }}
                  >
                    <Popup>
                      <div className="text-xs">
                        <p className="font-bold text-rose-700">{zone.name}</p>
                        <p>{zone.limitType}: <b>{zone.limitValue}</b></p>
                        <p>Your Truck: <b>{zone.vehicleValue}</b> (Safely Bypassed)</p>
                      </div>
                    </Popup>
                  </CircleMarker>
                ))}
                <Polyline
                  positions={routeCoords}
                  color={currentTrip.sobrietyCheck?.status === 'Drunk' ? '#e11d48' : '#2563eb'}
                  weight={5}
                />
              </MapContainer>
            )}
          </div>
        </div>
      </div>

      {/* Completed Trips & Driver Earnings History */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b font-bold text-slate-900 text-sm flex items-center justify-between">
          <span>Completed Trips &amp; Earnings History 💵</span>
          <span className="text-emerald-700 font-extrabold">Total Earned: ₹{totalDriverEarnings.toLocaleString('en-IN')}</span>
        </div>
        {completedTrips.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-500">
            No Owner-approved completed trips yet. Complete a trip and wait for your Owner&apos;s approval to see earnings here.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {completedTrips.map((t) => (
              <div key={t._id} className="p-4 flex flex-wrap justify-between items-center gap-3 text-xs">
                <div>
                  <p className="font-mono font-bold text-blue-700">{t.tripCode} &bull; {t.vehicle?.registrationNumber}</p>
                  <p className="text-slate-600">{t.origin?.name} &rarr; {t.destination?.name} ({t.distanceKm} km)</p>
                </div>
                <div className="text-right">
                  <p className="font-extrabold text-emerald-600 text-sm">+ ₹{(t.financials?.driverEarning || 0).toLocaleString('en-IN')}</p>
                  <p className="text-[11px] text-slate-400">Approved ✅</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
