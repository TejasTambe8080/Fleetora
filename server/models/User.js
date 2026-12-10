const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6 },
  role: { type: String, enum: ['owner', 'driver'], default: 'owner' },
  phone: { type: String, default: '+91 9876543210' },
  licenseNumber: { type: String, default: 'MH14-2022009812' },
  companyName: { type: String, default: 'Fleetora Logistics Pvt. Ltd.' },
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
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
