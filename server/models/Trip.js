const mongoose = require('mongoose');

const restrictedZoneSchema = new mongoose.Schema({
  name: String,
  lat: Number,
  lng: Number,
  limitType: String,
  limitValue: String,
  vehicleValue: String,
  bypassed: { type: Boolean, default: true }
}, { _id: false });

const tripExpenseSchema = new mongoose.Schema({
  category: {
    type: String,
    enum: ['Diesel', 'Toll', 'Driver Bata', 'Loading/Unloading', 'Maintenance', 'Other'],
    default: 'Diesel'
  },
  amount: { type: Number, required: true, min: 1 },
  note: { type: String, default: '' },
  addedByName: { type: String, default: 'Owner' },
  createdAt: { type: Date, default: Date.now }
});

const tripSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  tripCode: { type: String, required: true, unique: true },
  driver: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  driverName: { type: String, required: true },
  driverPhone: { type: String, default: '+91 9876543210' },
  vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true },
  supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Party' },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Party' },
  origin: {
    name: String,
    lat: Number,
    lng: Number
  },
  destination: {
    name: String,
    lat: Number,
    lng: Number
  },
  liveGps: {
    lat: Number,
    lng: Number,
    speedKmh: { type: Number, default: 0 },
    accuracyMeters: { type: Number },
    heading: { type: Number },
    progressPercent: { type: Number, default: 0 },
    gpsPermissionGranted: { type: Boolean, default: false },
    source: { type: String, default: 'none' },
    updatedAt: { type: Date }
  },
  liveCameraStream: {
    active: { type: Boolean, default: false },
    latestFrame: { type: String, default: '' },
    updatedAt: { type: Date }
  },
  cargoDescription: { type: String, default: 'Construction Raw Material' },
  cargoWeightTons: { type: Number, required: true },
  grossVehicleWeightTons: { type: Number, required: true },
  distanceKm: { type: Number, required: true },
  routeValidation: {
    isSafeForVehicle: { type: Boolean, default: true },
    roadStatus: {
      type: String,
      enum: ['ROAD_OK', 'CAUTION_BYPASS', 'OVERLOAD_BLOCKED'],
      default: 'ROAD_OK'
    },
    corridorName: { type: String, default: 'Standard HGV Highway Corridor' },
    estimatedDurationHrs: { type: Number, default: 0 },
    warnings: [String],
    restrictedZones: [restrictedZoneSchema],
    routeCoordinates: [[Number]]
  },
  cameraRequest: {
    pending: { type: Boolean, default: false },
    requestedAt: { type: Date }
  },
  sobrietyCheck: {
    status: { type: String, enum: ['Pending', 'Sober', 'Drunk'], default: 'Pending' },
    confidence: { type: Number, default: 0 },
    faceDetected: { type: Boolean, default: false },
    eyesDetected: { type: Number, default: 0 },
    facialExpression: { type: String, default: 'Not Scanned' },
    driverBehavior: { type: String, default: 'Awaiting Pre-Trip Scan' },
    rednessScore: { type: Number, default: 0 },
    capturedPhoto: { type: String, default: '' },
    checkedAt: { type: Date },
    remarks: { type: String, default: 'Awaiting driver pre-trip camera verification' }
  },
  sobrietyHistory: [{
    status: { type: String, enum: ['Sober', 'Drunk'] },
    confidence: Number,
    facialExpression: String,
    driverBehavior: String,
    eyesDetected: Number,
    capturedPhoto: { type: String, default: '' },
    checkedAt: { type: Date, default: Date.now }
  }],
  expenses: [tripExpenseSchema],
  financials: {
    materialCostPrice: { type: Number, default: 0 },
    sellingPrice: { type: Number, default: 0 },
    freightRevenue: { type: Number, default: 0 },
    driverEarning: { type: Number, default: 0 },
    paymentReceived: { type: Number, default: 0 },
    predictedFuelLiters: { type: Number, default: 0 },
    predictedFuelCost: { type: Number, default: 0 },
    tollAndMiscCost: { type: Number, default: 0 },
    loggedExpensesTotal: { type: Number, default: 0 },
    estimatedNetProfit: { type: Number, default: 0 }
  },
  approvedAt: { type: Date },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: {
    type: String,
    enum: ['Assigned', 'Blocked-Safety', 'In-Transit', 'Pending-Approval', 'Delivered'],
    default: 'Assigned'
  }
}, { timestamps: true });

module.exports = mongoose.model('Trip', tripSchema);
