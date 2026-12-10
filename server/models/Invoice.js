const mongoose = require('mongoose');

const invoiceItemSchema = new mongoose.Schema({
  description: { type: String, required: true },
  quantity: { type: Number, required: true },
  unit: { type: String, default: 'Tons' },
  rate: { type: Number, required: true },
  amount: { type: Number, required: true }
});

const invoiceSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  invoiceNumber: { type: String, required: true, unique: true },
  invoiceType: { type: String, enum: ['Sales', 'Purchase'], default: 'Sales' },
  party: { type: mongoose.Schema.Types.ObjectId, ref: 'Party', required: true },
  vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
  items: [invoiceItemSchema],
  subTotal: { type: Number, required: true },
  gstPercent: { type: Number, default: 18 },
  gstAmount: { type: Number, required: true },
  grandTotal: { type: Number, required: true },
  paidAmount: { type: Number, default: 0 },
  balanceDue: { type: Number, required: true },
  paymentStatus: { type: String, enum: ['Paid', 'Partial', 'Unpaid'], default: 'Unpaid' },
  paymentHistory: [{
    amount: Number,
    mode: { type: String, default: 'UPI' },
    paidAt: { type: Date, default: Date.now }
  }],
  deliveryAddress: { type: String },
  aiRiskAssessment: {
    riskLevel: { type: String, default: 'Low' },
    defaultProbability: { type: Number, default: 0.1 }
  }
}, { timestamps: true });

module.exports = mongoose.model('Invoice', invoiceSchema);
