const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6 },
  role: { type: String, enum: ['owner', 'driver'], default: 'owner' },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  phone: { type: String, default: '+91 9876543210' },
  licenseNumber: { type: String, default: 'MH14-2022009812' },
  driverStatus: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  companyName: { type: String, default: 'Fleetora Logistics Pvt. Ltd.' },
  businessAddress: { type: String, default: 'Pune-Nashik Highway, Pimpri, Pune, Maharashtra - 411018' },
  businessPhone: { type: String, default: '+91 98220 11223' },
  businessGstin: { type: String, default: '27AABCF1429B1Z5' },
  businessLogo: { type: String, default: '' },
  isEmailVerified: { type: Boolean, default: false },
  emailVerificationOtp: { type: String, select: false },
  emailVerificationExpires: { type: Date, select: false },
  resetPasswordOtp: { type: String, select: false },
  resetPasswordExpires: { type: Date, select: false },
  preferences: {
    defaultGstPercent: { type: Number, default: 18 },
    dieselPriceInr: { type: Number, default: 92 },
    geminiApiKey: { type: String, default: '', select: false }
  }
}, { timestamps: true });

userSchema.pre('save', async function (next) {
  if (this.role === 'owner' && !this.businessId) {
    this.businessId = this._id;
  }
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

/**
 * Scope driver queries to the owning business account via either `owner` or `businessId`.
 */
userSchema.statics.ownerDriversFilter = function (ownerId, extra = {}) {
  return {
    ...extra,
    role: 'driver',
    $or: [{ owner: ownerId }, { businessId: ownerId }]
  };
};

module.exports = mongoose.model('User', userSchema);
