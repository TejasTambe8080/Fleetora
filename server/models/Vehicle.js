const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  registrationNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
  modelName: { type: String, required: true },
  vehicleType: { type: String, enum: ['Truck', 'Tempo', 'Trailer', 'Dumper'], default: 'Truck' },
  dimensions: {
    heightMeters: { type: Number, required: true },
    widthMeters: { type: Number, required: true },
    lengthMeters: { type: Number, required: true }
  },
  weightSpecs: {
    tareWeightTons: { type: Number, required: true },
    maxPayloadTons: { type: Number, required: true }
  },
  odometerKm: { type: Number, default: 15000 },
  daysSinceLastService: { type: Number, default: 30 },
  fuelEfficiencyKmpl: { type: Number, default: 4.5 },
  status: { type: String, enum: ['Available', 'Assigned', 'In-Transit', 'Maintenance'], default: 'Available' },
  currentLocation: {
    lat: { type: Number, default: 18.6298 },
    lng: { type: Number, default: 73.7997 },
    speedKmh: { type: Number, default: 0 },
    accuracyMeters: { type: Number },
    address: { type: String, default: 'Pimpri Depot, Pune' },
    updatedAt: { type: Date }
  }
}, { timestamps: true });

module.exports = mongoose.model('Vehicle', vehicleSchema);
