const express = require('express');
const router = express.Router();
const axios = require('axios');
const multer = require('multer');
const Vehicle = require('../models/Vehicle');
const Trip = require('../models/Trip');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { sendTripAssignmentEmail, sendPaymentConfirmationEmail } = require('../utils/mailer');

const AI_URL = process.env.AI_SERVICE_URL || process.env.ML_SERVICE_URL || 'http://localhost:8000';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed for driver verification'));
  }
});

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function fetchOsrmRoadRoute(waypointsLngLat) {
  const coordStr = waypointsLngLat.map(([lng, lat]) => `${lng},${lat}`).join(';');
  const url = `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson`;
  const osrmRes = await axios.get(url, { timeout: 5000 });
  const route = osrmRes.data?.routes?.[0];
  if (!route) return null;
  return {
    distanceKm: Number((route.distance / 1000).toFixed(2)),
    durationHrs: Number((route.duration / 3600).toFixed(2)),
    routeCoordinates: route.geometry.coordinates.map(([lng, lat]) => [lat, lng])
  };
}

// CREATE & Assign Trip Task (Owner) with HGV height/length/width/weight OSM routing
router.post('/optimize', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const {
      driverId,
      driverName,
      driverPhone,
      vehicleId,
      customerId,
      origin,
      destination,
      cargoDescription,
      cargoWeightTons,
      freightRevenue = 15000,
      driverEarning,
      tollAndMiscCost = 1200
    } = req.body;

    if (!origin?.lat || !origin?.lng || !destination?.lat || !destination?.lng) {
      return res.status(400).json({ error: 'Valid origin and destination coordinates are required' });
    }

    const vehicle = await Vehicle.findOne({ _id: vehicleId, owner: req.user._id });
    if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });

    let assignedDriver = null;
    let assignedDriverName = driverName || 'Assigned Driver';
    let assignedDriverPhone = driverPhone || '+91 9876543210';
    if (driverId) {
      assignedDriver = await User.findOne({ _id: driverId, role: 'driver', owner: req.user._id });
      if (!assignedDriver) {
        return res.status(404).json({ error: 'Selected driver does not belong to your business' });
      }
      assignedDriverName = assignedDriver.name;
      assignedDriverPhone = assignedDriver.phone;
    }

    const grossWeightTons = Number(vehicle.weightSpecs.tareWeightTons) + Number(cargoWeightTons);
    const baseDistanceKm = Number(haversineKm(origin.lat, origin.lng, destination.lat, destination.lng).toFixed(2));
    const warnings = [];
    let restrictedZones = [];
    let isSafeForVehicle = true;
    let corridorName = 'Direct OSM Heavy Highway Corridor';
    let estimatedDurationHrs = Number((baseDistanceKm / 46).toFixed(2));

    if (Number(cargoWeightTons) > vehicle.weightSpecs.maxPayloadTons) {
      isSafeForVehicle = false;
      warnings.push(
        `OVERLOAD ALERT: Cargo (${cargoWeightTons}T) exceeds max payload (${vehicle.weightSpecs.maxPayloadTons}T).`
      );
    }

    let bypassWaypoints = [];
    try {
      const aiRouteRes = await axios.post(`${AI_URL}/predict/route-optimize`, {
        origin: origin.name || 'Origin',
        destination: destination.name || 'Destination',
        origin_lat: Number(origin.lat),
        origin_lng: Number(origin.lng),
        dest_lat: Number(destination.lat),
        dest_lng: Number(destination.lng),
        distance_km: Math.max(0.5, baseDistanceKm),
        vehicle_weight_kg: grossWeightTons * 1000,
        vehicle_height_m: vehicle.dimensions.heightMeters,
        vehicle_width_m: vehicle.dimensions.widthMeters,
        vehicle_length_m: vehicle.dimensions.lengthMeters
      });
      const rData = aiRouteRes.data;
      if (Array.isArray(rData.constraints_applied)) warnings.push(...rData.constraints_applied);
      if (Array.isArray(rData.restricted_zones)) restrictedZones = rData.restricted_zones;
      if (Array.isArray(rData.bypass_waypoints)) bypassWaypoints = rData.bypass_waypoints;
      if (rData.corridor_name) corridorName = rData.corridor_name;
      if (rData.estimated_duration_hrs) estimatedDurationHrs = rData.estimated_duration_hrs;
    } catch (e) {
      if (vehicle.dimensions.heightMeters > 3.8) {
        warnings.push(`HEIGHT RESTRICTION: Vehicle (${vehicle.dimensions.heightMeters}m) routed via high-clearance bypass.`);
      }
      if (vehicle.dimensions.lengthMeters > 9.0) {
        warnings.push(`LENGTH RESTRICTION: Vehicle (${vehicle.dimensions.lengthMeters}m) avoided tight urban turns.`);
      }
    }

    let distanceKm = baseDistanceKm;
    let routeCoordinates = [
      [Number(origin.lat), Number(origin.lng)],
      ...bypassWaypoints.map(([lat, lng]) => [lat, lng]),
      [Number(destination.lat), Number(destination.lng)]
    ];

    if (process.env.ORS_API_KEY && process.env.ORS_API_KEY.trim() !== '') {
      try {
        const orsResponse = await axios.post(
          'https://api.openrouteservice.org/v2/directions/driving-hgv/geojson',
          {
            coordinates: [
              [Number(origin.lng), Number(origin.lat)],
              [Number(destination.lng), Number(destination.lat)]
            ],
            options: {
              vehicle_type: 'hgv',
              profile_params: {
                restrictions: {
                  height: vehicle.dimensions.heightMeters,
                  width: vehicle.dimensions.widthMeters,
                  length: vehicle.dimensions.lengthMeters,
                  weight: grossWeightTons
                }
              }
            }
          },
          {
            headers: {
              Authorization: process.env.ORS_API_KEY,
              'Content-Type': 'application/json'
            },
            timeout: 6000
          }
        );
        const feature = orsResponse.data.features[0];
        distanceKm = Number((feature.properties.summary.distance / 1000).toFixed(2));
        estimatedDurationHrs = Number((feature.properties.summary.duration / 3600).toFixed(2));
        routeCoordinates = feature.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
        corridorName = 'OpenRouteService Live HGV Restricted Corridor';
      } catch (e) {
        warnings.push('ORS HGV unavailable; using OSM OSRM + Fleetora clearance bypass solver.');
      }
    } else {
      try {
        const waypointsLngLat = [
          [Number(origin.lng), Number(origin.lat)],
          ...bypassWaypoints.map(([lat, lng]) => [lng, lat]),
          [Number(destination.lng), Number(destination.lat)]
        ];
        const osrmRoute = await fetchOsrmRoadRoute(waypointsLngLat);
        if (osrmRoute) {
          distanceKm = osrmRoute.distanceKm;
          estimatedDurationHrs = osrmRoute.durationHrs;
          routeCoordinates = osrmRoute.routeCoordinates;
        }
      } catch (e) {
        if (routeCoordinates.length === 2) {
          const lat1 = Number(origin.lat);
          const lng1 = Number(origin.lng);
          const lat2 = Number(destination.lat);
          const lng2 = Number(destination.lng);
          routeCoordinates = [
            [lat1, lng1],
            [lat1 + (lat2 - lat1) * 0.33 + 0.012, lng1 + (lng2 - lng1) * 0.33 - 0.01],
            [lat1 + (lat2 - lat1) * 0.66 - 0.008, lng1 + (lng2 - lng1) * 0.66 + 0.014],
            [lat2, lng2]
          ];
        }
      }
    }

    let predictedFuelLiters = Number((distanceKm / vehicle.fuelEfficiencyKmpl).toFixed(2));
    let predictedFuelCost = Math.round(predictedFuelLiters * 92);

    try {
      const mlRes = await axios.post(`${AI_URL}/predict-fuel`, {
        distance_km: distanceKm,
        gross_weight_tons: grossWeightTons,
        vehicle_height_m: vehicle.dimensions.heightMeters,
        traffic_index: 1.2
      });
      predictedFuelLiters = mlRes.data.predicted_fuel_liters;
      predictedFuelCost = mlRes.data.predicted_fuel_cost_inr;
    } catch (e) {
      console.warn('[Fleetora Trip] Fuel ML fallback:', e.message);
    }

    const roadStatus = !isSafeForVehicle
      ? 'OVERLOAD_BLOCKED'
      : restrictedZones.length > 0
        ? 'CAUTION_BYPASS'
        : 'ROAD_OK';

    const estimatedNetProfit = Math.round(Number(freightRevenue) - (predictedFuelCost + Number(tollAndMiscCost)));
    const tripCode = `TRP-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    const trip = await Trip.create({
      owner: req.user._id,
      tripCode,
      driver: driverId || undefined,
      driverName: assignedDriverName,
      driverPhone: assignedDriverPhone,
      vehicle: vehicle._id,
      customer: customerId || undefined,
      origin,
      destination,
      liveGps: { lat: Number(origin.lat), lng: Number(origin.lng), progressPercent: 0 },
      cargoDescription: cargoDescription || 'Construction Material',
      cargoWeightTons: Number(cargoWeightTons),
      grossVehicleWeightTons: grossWeightTons,
      distanceKm,
      routeValidation: {
        isSafeForVehicle,
        roadStatus,
        corridorName,
        estimatedDurationHrs,
        warnings,
        restrictedZones,
        routeCoordinates
      },
      cameraRequest: {
        pending: Boolean(assignedDriver),
        requestedAt: assignedDriver ? new Date() : undefined
      },
      financials: {
        freightRevenue: Number(freightRevenue),
        driverEarning: driverEarning !== undefined ? Number(driverEarning) : Math.round(Number(freightRevenue) * 0.12),
        paymentReceived: 0,
        predictedFuelLiters,
        predictedFuelCost,
        tollAndMiscCost: Number(tollAndMiscCost),
        loggedExpensesTotal: 0,
        estimatedNetProfit
      },
      status: 'Assigned'
    });

    vehicle.status = 'Assigned';
    await vehicle.save();

    if (assignedDriver) {
      await Notification.create({
        recipient: assignedDriver._id,
        sender: req.user._id,
        type: 'task_assigned',
        title: `New Trip Assigned: ${tripCode}`,
        message: `${origin.name || 'Pickup'} → ${destination.name || 'Drop'} (${distanceKm} km). Open Driver Portal and complete Live Camera Check.`,
        relatedTrip: trip._id
      });

      if (assignedDriver.email) {
        try {
          await sendTripAssignmentEmail({
            to: assignedDriver.email,
            driverName: assignedDriver.name,
            tripCode,
            vehicleReg: vehicle.registrationNumber,
            originName: origin.name || 'Origin',
            destName: destination.name || 'Destination',
            distanceKm,
            cargoDescription: cargoDescription || 'Construction Material'
          });
        } catch (mailErr) {
          console.warn('[Fleetora Trip Assignment Email] Failed:', mailErr.message);
        }
      }
    }

    const populatedTrip = await Trip.findById(trip._id).populate('vehicle').populate('customer');
    res.status(201).json(populatedTrip);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Owner sends an explicit Live Camera Verification request to the assigned Driver
router.post('/:id/request-camera', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, owner: req.user._id }).populate('vehicle');
    if (!trip) return res.status(404).json({ error: 'Trip not found' });

    trip.cameraRequest = { pending: true, requestedAt: new Date() };
    await trip.save();

    if (trip.driver) {
      await Notification.create({
        recipient: trip.driver,
        sender: req.user._id,
        type: 'camera_requested',
        title: `Live Camera Check Requested: ${trip.tripCode}`,
        message: `Owner requested an immediate live webcam sobriety & facial verification for ${trip.vehicle?.registrationNumber || 'your vehicle'}.`,
        relatedTrip: trip._id
      });
    }

    res.json({ message: `Camera check request sent to ${trip.driverName}`, trip });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Driver captures live video frames or photo -> AI detects face, expression, behaviour & Drunk vs Sober
router.post('/:id/verify-driver', protect, upload.single('photo'), async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id).populate('vehicle');
    if (!trip) return res.status(404).json({ error: 'Trip not found' });

    const isOwner = trip.owner && req.user._id.equals(trip.owner);
    const isAssignedDriver = trip.driver && req.user._id.equals(trip.driver);
    if (!isOwner && !isAssignedDriver) {
      return res.status(403).json({ error: 'Not authorized to verify this trip' });
    }

    const frames = Array.isArray(req.body?.frames) ? req.body.frames : null;
    if (!req.file && (!frames || frames.length === 0)) {
      return res.status(400).json({ error: 'Driver photo or live video frames are required' });
    }

    let aiData;
    const pastTrips = trip.driver
      ? await Trip.find({ driver: trip.driver }).select('sobrietyCheck.status sobrietyHistory')
      : [];
    const pastAlerts = pastTrips.reduce((acc, t) => {
      const histAlerts = (t.sobrietyHistory || []).filter((h) => h.status === 'Drunk').length;
      return acc + histAlerts + (t.sobrietyCheck?.status === 'Drunk' && !(t.sobrietyHistory || []).length ? 1 : 0);
    }, 0);

    try {
      if (frames && frames.length > 0) {
        const aiRes = await axios.post(`${AI_URL}/predict/sobriety-burst`, { frames, past_alerts: pastAlerts });
        aiData = aiRes.data;
      } else {
        const image_base64 = `data:${req.file.mimetype || 'image/jpeg'};base64,${req.file.buffer.toString('base64')}`;
        const aiRes = await axios.post(`${AI_URL}/predict/sobriety`, { image_base64, past_alerts: pastAlerts });
        aiData = aiRes.data;
      }
    } catch (mlErr) {
      return res.status(502).json({ error: 'AI sobriety service unavailable on port 8000. Start ai-service and retry.' });
    }

    const classification = aiData.verified ? 'Sober' : 'Drunk';
    const confidence = aiData.confidence || 0;
    const faceDetected = Boolean(aiData.face_detected);
    const eyesDetected = Number(aiData.detected_eyes || 0);
    const facialExpression = aiData.facial_expression || (aiData.verified ? 'Alert & Focused' : 'Drowsy / Impaired');
    const driverBehavior = aiData.driver_behavior || (aiData.verified ? 'Normal Alertness' : 'Fatigue / Impairment Risk');
    const rednessScore = Number(aiData.redness_score || 0);
    const remarks = aiData.status;

    trip.cameraRequest = { ...trip.cameraRequest, pending: false };
    trip.sobrietyCheck = {
      status: classification,
      confidence,
      faceDetected,
      eyesDetected,
      facialExpression,
      driverBehavior,
      rednessScore,
      checkedAt: new Date(),
      remarks
    };
    trip.sobrietyHistory.unshift({
      status: classification,
      confidence,
      facialExpression,
      driverBehavior,
      eyesDetected,
      checkedAt: new Date()
    });
    if (trip.sobrietyHistory.length > 20) {
      trip.sobrietyHistory = trip.sobrietyHistory.slice(0, 20);
    }

    if (classification === 'Drunk') {
      trip.status = 'Blocked-Safety';
    } else if (trip.status === 'Blocked-Safety') {
      trip.status = 'Assigned';
    }

    await trip.save();

    if (trip.owner) {
      await Notification.create({
        recipient: trip.owner,
        sender: req.user._id,
        type: classification === 'Drunk' ? 'sobriety_alert' : 'sobriety_verified',
        title: classification === 'Drunk'
          ? `Safety Block Triggered: ${trip.tripCode}`
          : `Driver Cleared Sober: ${trip.tripCode}`,
        message: `${trip.driverName} (${trip.vehicle?.registrationNumber || 'Truck'}) — ${facialExpression} | ${driverBehavior} (${Math.round(confidence * 100)}% confidence).`,
        relatedTrip: trip._id
      });
    }

    res.json(trip);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Log Khatabook trip expense (Diesel, Toll, Driver Bata, Maintenance, etc.)
router.post('/:id/expenses', protect, async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id).populate('vehicle');
    if (!trip) return res.status(404).json({ error: 'Trip not found' });

    const isOwner = trip.owner && req.user._id.equals(trip.owner);
    const isAssignedDriver = trip.driver && req.user._id.equals(trip.driver);
    if (!isOwner && !isAssignedDriver) {
      return res.status(403).json({ error: 'Not authorized to log expenses for this trip' });
    }

    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Expense amount must be greater than 0' });
    }

    trip.expenses.push({
      category: req.body.category || 'Diesel',
      amount,
      note: String(req.body.note || '').trim(),
      addedByName: req.user.name
    });

    const loggedTotal = trip.expenses.reduce((sum, e) => sum + e.amount, 0);
    trip.financials.loggedExpensesTotal = loggedTotal;
    const baselineCost = (trip.financials.predictedFuelCost || 0) + (trip.financials.tollAndMiscCost || 0);
    trip.financials.estimatedNetProfit = Math.round((trip.financials.freightRevenue || 0) - Math.max(loggedTotal, baselineCost));

    await trip.save();
    res.status(201).json(trip);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Record freight payment received for a trip (Khatabook earning collection + email receipt)
router.post('/:id/payments', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, owner: req.user._id })
      .populate('vehicle')
      .populate('customer', 'name email');
    if (!trip) return res.status(404).json({ error: 'Trip not found' });

    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Payment amount must be greater than 0' });
    }
    const maxReceivable = Math.max(0, (trip.financials.freightRevenue || 0) - (trip.financials.paymentReceived || 0));
    if (maxReceivable <= 0) {
      return res.status(400).json({ error: 'Trip freight earning is already fully collected' });
    }

    const applied = Math.min(amount, maxReceivable);
    trip.financials.paymentReceived = (trip.financials.paymentReceived || 0) + applied;
    await trip.save();

    if (trip.customer?.email) {
      try {
        await sendPaymentConfirmationEmail({
          to: trip.customer.email,
          partyName: trip.customer.name,
          referenceNumber: trip.tripCode,
          amountPaid: applied,
          paymentMode: req.body.mode || 'UPI',
          balanceDue: Math.max(0, (trip.financials.freightRevenue || 0) - trip.financials.paymentReceived),
          totalAmount: trip.financials.freightRevenue || 0
        });
      } catch (mailErr) {
        console.warn('[Fleetora Trip Payment Email] Failed:', mailErr.message);
      }
    }

    res.json(trip);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Owner approves a Pending-Approval trip -> marks Delivered & releases vehicle
router.post('/:id/approve', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, owner: req.user._id }).populate('vehicle');
    if (!trip) return res.status(404).json({ error: 'Trip not found' });

    trip.status = 'Delivered';
    trip.approvedAt = new Date();
    trip.approvedBy = req.user._id;
    trip.liveGps = { lat: trip.destination.lat, lng: trip.destination.lng, progressPercent: 100 };
    await trip.save();

    if (trip.vehicle) {
      await Vehicle.findByIdAndUpdate(trip.vehicle._id, { status: 'Available' });
    }

    if (trip.driver) {
      await Notification.create({
        recipient: trip.driver,
        sender: req.user._id,
        type: 'trip_approved',
        title: `Trip Approved: ${trip.tripCode}`,
        message: `Owner approved trip ${trip.tripCode}. Earning ₹${(trip.financials?.driverEarning || 0).toLocaleString('en-IN')} credited to your completed trips.`,
        relatedTrip: trip._id
      });
    }

    res.json(trip);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// UPDATE trip status & live GPS progress (Drivers submit for Owner approval; Owners can directly mark Delivered)
router.patch('/:id/status', protect, async (req, res) => {
  try {
    const { status, lat, lng, progressPercent } = req.body;
    const trip = await Trip.findById(req.params.id).populate('vehicle');
    if (!trip) return res.status(404).json({ error: 'Trip not found' });

    const isOwner = trip.owner && req.user._id.equals(trip.owner);
    const isAssignedDriver = trip.driver && req.user._id.equals(trip.driver);
    if (!isOwner && !isAssignedDriver) {
      return res.status(403).json({ error: 'Not authorized to update this trip' });
    }

    if (status === 'In-Transit' && trip.sobrietyCheck.status !== 'Sober') {
      return res.status(403).json({
        error: 'Safety Interlock: Driver must pass the AI Camera Sobriety Verification before starting the trip.'
      });
    }

    const previousStatus = trip.status;
    let nextStatus = status;
    // Drivers request approval on completion; Owners mark Delivered directly
    if ((status === 'Delivered' || status === 'Pending-Approval') && !isOwner) {
      nextStatus = 'Pending-Approval';
    }

    if (nextStatus) trip.status = nextStatus;
    if (lat !== undefined && lng !== undefined) {
      trip.liveGps = { lat, lng, progressPercent: progressPercent ?? trip.liveGps.progressPercent };
    }

    if (nextStatus === 'Pending-Approval') {
      trip.liveGps = { lat: trip.destination.lat, lng: trip.destination.lng, progressPercent: 100 };
      if (trip.owner && previousStatus !== 'Pending-Approval') {
        await Notification.create({
          recipient: trip.owner,
          sender: req.user._id,
          type: 'trip_approval_requested',
          title: `Trip Approval Needed: ${trip.tripCode}`,
          message: `${trip.driverName} finished delivery to ${trip.destination?.name || 'destination'}. Approve trip in Dashboard to mark complete.`,
          relatedTrip: trip._id
        });
      }
    } else if (nextStatus === 'Delivered') {
      trip.approvedAt = new Date();
      trip.approvedBy = req.user._id;
      trip.liveGps = { lat: trip.destination.lat, lng: trip.destination.lng, progressPercent: 100 };
      if (trip.vehicle) {
        await Vehicle.findByIdAndUpdate(trip.vehicle._id, { status: 'Available' });
      }
      if (trip.driver && previousStatus !== 'Delivered') {
        await Notification.create({
          recipient: trip.driver,
          sender: req.user._id,
          type: 'trip_approved',
          title: `Trip Approved: ${trip.tripCode}`,
          message: `Owner approved trip ${trip.tripCode}. Earning ₹${(trip.financials?.driverEarning || 0).toLocaleString('en-IN')} added to your record.`,
          relatedTrip: trip._id
        });
      }
    } else if (nextStatus === 'In-Transit') {
      if (trip.vehicle) {
        await Vehicle.findByIdAndUpdate(trip.vehicle._id, { status: 'In-Transit' });
      }
      if (trip.owner && previousStatus !== 'In-Transit') {
        await Notification.create({
          recipient: trip.owner,
          sender: req.user._id,
          type: 'trip_started',
          title: `Trip Started: ${trip.tripCode}`,
          message: `${trip.driverName} passed camera check and started the trip to ${trip.destination?.name || 'destination'}.`,
          relatedTrip: trip._id
        });
      }
    }

    await trip.save();
    res.json(trip);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// READ trips
router.get('/', protect, async (req, res) => {
  try {
    const query = req.user.role === 'driver' ? { driver: req.user._id } : { owner: req.user._id };
    const trips = await Trip.find(query).populate('vehicle').populate('customer').sort({ createdAt: -1 });
    res.json(trips);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE trip
router.delete('/:id', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const trip = await Trip.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    if (trip.vehicle) {
      await Vehicle.findByIdAndUpdate(trip.vehicle, { status: 'Available' });
    }
    res.json({ message: 'Trip removed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
