const express = require('express');
const router = express.Router();
const Vehicle = require('../models/Vehicle');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

function pickVehicleFields(body) {
  const fields = {};
  if (body.registrationNumber !== undefined) fields.registrationNumber = body.registrationNumber;
  if (body.modelName !== undefined) fields.modelName = body.modelName;
  if (body.vehicleType !== undefined) fields.vehicleType = body.vehicleType;
  if (body.dimensions !== undefined) {
    fields.dimensions = {
      heightMeters: Number(body.dimensions.heightMeters),
      widthMeters: Number(body.dimensions.widthMeters),
      lengthMeters: Number(body.dimensions.lengthMeters)
    };
  }
  if (body.weightSpecs !== undefined) {
    fields.weightSpecs = {
      tareWeightTons: Number(body.weightSpecs.tareWeightTons),
      maxPayloadTons: Number(body.weightSpecs.maxPayloadTons)
    };
  }
  if (body.odometerKm !== undefined) fields.odometerKm = Number(body.odometerKm);
  if (body.daysSinceLastService !== undefined) fields.daysSinceLastService = Number(body.daysSinceLastService);
  if (body.fuelEfficiencyKmpl !== undefined) fields.fuelEfficiencyKmpl = Number(body.fuelEfficiencyKmpl);
  if (body.status !== undefined) fields.status = body.status;
  return fields;
}

// READ owner's vehicles
router.get('/', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const vehicles = await Vehicle.find({ owner: req.user._id }).sort({ createdAt: -1 });
    res.json(vehicles);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CREATE vehicle
router.post('/', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const vehicle = await Vehicle.create({ ...pickVehicleFields(req.body), owner: req.user._id });
    res.status(201).json(vehicle);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// UPDATE vehicle
router.put('/:id', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const vehicle = await Vehicle.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      pickVehicleFields(req.body),
      { new: true, runValidators: true }
    );
    if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });
    res.json(vehicle);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE vehicle
router.delete('/:id', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const vehicle = await Vehicle.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });
    res.json({ message: 'Vehicle deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
