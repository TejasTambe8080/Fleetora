const express = require('express');
const router = express.Router();
const Party = require('../models/Party');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

function pickPartyFields(body) {
  const fields = {};
  if (body.name !== undefined) fields.name = body.name;
  if (body.partyType !== undefined) fields.partyType = body.partyType;
  if (body.phone !== undefined) fields.phone = body.phone;
  if (body.email !== undefined) fields.email = body.email;
  if (body.gstin !== undefined) fields.gstin = body.gstin;
  if (body.address !== undefined) fields.address = body.address;
  if (body.materialCategory !== undefined) fields.materialCategory = body.materialCategory;
  return fields;
}

// READ owner's parties
router.get('/', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const filter = { owner: req.user._id };
    if (req.query.partyType) filter.partyType = req.query.partyType;
    const parties = await Party.find(filter).sort({ createdAt: -1 });
    res.json(parties);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CREATE party
router.post('/', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const party = await Party.create({ ...pickPartyFields(req.body), owner: req.user._id });
    res.status(201).json(party);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// UPDATE party
router.put('/:id', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const party = await Party.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      pickPartyFields(req.body),
      { new: true, runValidators: true }
    );
    if (!party) return res.status(404).json({ error: 'Party not found' });
    res.json(party);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE party
router.delete('/:id', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const party = await Party.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!party) return res.status(404).json({ error: 'Party not found' });
    res.json({ message: 'Party record deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
