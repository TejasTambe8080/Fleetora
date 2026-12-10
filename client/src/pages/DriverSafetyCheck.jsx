import React, { useState, useEffect, useCallback } from 'react';
import { nodeApi } from '../services/api';
import { Camera, ShieldCheck, ShieldAlert, Clock, RefreshCw, Smile, Eye, History, AlertCircle } from 'lucide-react';

export default function DriverSafetyCheck() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadTrips = useCallback(async () => {
    try {
      const { data } = await nodeApi.get('/trips');
      setTrips(Array.isArray(data) ? data : []);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load driver safety records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTrips();
    const timer = setInterval(loadTrips, 2000);
    return () => clearInterval(timer);
  }, [loadTrips]);

  const sendCameraRequest = async (trip) => {
    setNotice('');
    setError('');
    try {
      const { data } = await nodeApi.post(`/trips/${trip._id}/request-camera`);
      setNotice(data.message || `Camera check request sent to ${trip.driverName}.`);
      loadTrips();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not send camera request.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 sm:p-6 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Camera size={20} className="text-blue-600" /> Driver Sobriety & Camera Check
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Send a live camera request to any driver. When the driver opens their camera, AI checks their face, eyes, and past history and shows the result here.
          </p>
        </div>
        <button
          type="button"
          onClick={loadTrips}
          className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5"
        >
          <RefreshCw size={14} /> Refresh Results
        </button>
      </div>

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

      {loading ? (
        <div className="bg-white p-8 rounded-xl border text-center text-xs text-slate-500">Loading driver checks...</div>
      ) : trips.length === 0 ? (
        <div className="bg-white p-8 rounded-xl border text-center text-sm text-slate-500">
          No trips assigned yet. Assign a trip in <b>Assign Trip & Map Route</b> to request a driver camera check.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {trips.map((t) => {
            const check = t.sobrietyCheck || {};
            const history = Array.isArray(t.sobrietyHistory) ? t.sobrietyHistory : [];
            const isSober = check.status === 'Sober';
            const isDrunk = check.status === 'Drunk';
            const streamActive = Boolean(
              t.liveCameraStream?.active &&
              t.liveCameraStream?.latestFrame &&
              t.liveCameraStream?.updatedAt &&
              Date.now() - new Date(t.liveCameraStream.updatedAt).getTime() < 15000
            );

            return (
              <div key={t._id} className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b pb-3">
                  <div>
                    <p className="font-mono text-xs font-bold text-blue-700">{t.tripCode}</p>
                    <h3 className="text-base font-bold text-slate-900">{t.driverName}</h3>
                    <p className="text-xs text-slate-500">
                      Truck: <b>{t.vehicle?.registrationNumber}</b> &bull; {t.origin?.name} &rarr; {t.destination?.name}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${
                      isSober
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : isDrunk
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {isSober ? (
                      <>
                        <ShieldCheck size={14} /> Safe / Sober ({Math.round((check.confidence || 0) * 100)}%)
                      </>
                    ) : isDrunk ? (
                      <>
                        <ShieldAlert size={14} /> Not Safe for Driving ({Math.round((check.confidence || 0) * 100)}%)
                      </>
                    ) : (
                      <>
                        <Clock size={14} /> {streamActive ? 'Driver Camera Open LIVE' : t.cameraRequest?.pending ? 'Waiting for Driver Camera' : 'Not Checked Yet'}
                      </>
                    )}
                  </span>
                </div>

                {streamActive && (
                  <div className="rounded-xl border-2 border-rose-300 bg-slate-950 p-2 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold text-white px-1">
                      <span className="flex items-center gap-1.5 text-rose-400">
                        <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" /> LIVE CAMERA VIDEO FROM DRIVER
                      </span>
                      <span className="text-slate-300">
                        Updated {new Date(t.liveCameraStream.updatedAt).toLocaleTimeString()}
                      </span>
                    </div>
                    <img
                      src={t.liveCameraStream.latestFrame}
                      alt={`${t.driverName} live webcam`}
                      className="w-full h-48 object-cover rounded-lg border border-slate-800"
                    />
                  </div>
                )}

                {check.status !== 'Pending' && check.status ? (
                  <div className="space-y-3">
                    {check.capturedPhoto && !streamActive && (
                      <div className="flex items-center gap-3 bg-slate-50 p-2.5 rounded-xl border">
                        <img
                          src={check.capturedPhoto}
                          alt={`AI captured frame for ${t.driverName}`}
                          className="w-24 h-20 object-cover rounded-lg border border-slate-200 shrink-0"
                        />
                        <div className="text-xs space-y-0.5">
                          <p className="font-bold text-slate-800">AI Captured Driver Photo</p>
                          <p className="text-slate-500">
                            {check.checkedAt ? `Captured at ${new Date(check.checkedAt).toLocaleTimeString()}` : 'Latest verification frame'}
                          </p>
                          <p className={isSober ? 'text-emerald-700 font-bold' : 'text-rose-700 font-bold'}>
                            {isSober ? 'Both Eyes Open & Alert' : 'Safety Alert: Eyes Closed / Drowsy / Impaired'}
                          </p>
                        </div>
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div className="bg-slate-50 p-2.5 rounded-lg border">
                        <span className="text-slate-500 flex items-center gap-1"><Smile size={12} /> Facial Expression</span>
                        <p className="font-bold text-slate-800 mt-0.5">{check.facialExpression || 'N/A'}</p>
                      </div>
                      <div className="bg-slate-50 p-2.5 rounded-lg border">
                        <span className="text-slate-500 flex items-center gap-1"><Eye size={12} /> Face &amp; Open Eyes</span>
                        <p className="font-bold text-slate-800 mt-0.5">
                          {check.faceDetected ? `${check.eyesDetected || 0} / 2 Open Eyes Detected` : 'Face Not Clear'}
                        </p>
                      </div>
                      <div className={`p-2.5 rounded-lg border col-span-2 ${isSober ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-900'}`}>
                        <span className="font-semibold">AI Verdict: </span>
                        <b>{check.driverBehavior || check.remarks}</b>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-lg border">
                    Click <b>Send Camera Request</b> below. When the driver opens their camera, live video and AI captured photos will appear right here.
                  </p>
                )}

                {history.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <p className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1">
                      <History size={12} /> Past Camera Checks ({history.length})
                    </p>
                    <div className="space-y-1 max-h-24 overflow-y-auto">
                      {history.slice(0, 4).map((h, i) => (
                        <div key={i} className="text-[11px] flex justify-between items-center bg-slate-50 px-2.5 py-1 rounded border">
                          <span className={h.status === 'Sober' ? 'text-emerald-700 font-bold' : 'text-rose-700 font-bold'}>
                            {h.status} ({Math.round((h.confidence || 0) * 100)}%) — {h.facialExpression}
                          </span>
                          <span className="text-slate-400">{new Date(h.checkedAt).toLocaleTimeString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t">
                  <span className="text-xs text-slate-500">
                    Trip Status: <b className="text-slate-800">{t.status}</b>
                  </span>
                  {t.status !== 'Delivered' && (
                    <button
                      type="button"
                      onClick={() => sendCameraRequest(t)}
                      className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 transition"
                    >
                      <Camera size={14} /> {t.cameraRequest?.pending ? 'Resend Camera Request' : 'Send Camera Request'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
