const mongoose = require('mongoose');

const partySchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  name: { type: String, required: true },
  partyType: { type: String, enum: ['Supplier', 'Customer'], required: true },
  phone: { type: String, required: true },
  email: { type: String },
  gstin: { type: String, uppercase: true },
  address: { type: String, required: true },
  materialCategory: { type: String, default: 'Raw & Construction Material' },
  totalBilled: { type: Number, default: 0 },
  totalPaid: { type: Number, default: 0 },
  pendingBalance: { type: Number, default: 0 },
  avgPaymentDelayDays: { type: Number, default: 6 },
  orderCount: { type: Number, default: 1 }
}, { timestamps: true });

module.exports = mongoose.model('Party', partySchema);
