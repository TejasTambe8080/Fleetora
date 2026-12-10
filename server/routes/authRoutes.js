const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const axios = require('axios');
const crypto = require('crypto');
const User = require('../models/User');
const Trip = require('../models/Trip');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const {
  isEmailConfigured,
  sendRegistrationVerificationEmail,
  sendPasswordResetOtpEmail
} = require('../utils/mailer');

const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET || 'fleetora_secret_key_2026', {
    expiresIn: '7d'
  });
};

function generateOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function serializeUser(user, token) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    owner: user.owner,
    businessId: user.businessId || user.owner || user._id,
    phone: user.phone,
    licenseNumber: user.licenseNumber,
    companyName: user.companyName,
    businessAddress: user.businessAddress,
    businessPhone: user.businessPhone,
    businessGstin: user.businessGstin,
    businessLogo: user.businessLogo,
    isEmailVerified: Boolean(user.isEmailVerified),
    ...(token ? { token } : {})
  };
}

// @route POST /api/auth/register (Public registration is Business Owner only; Drivers are created by Owners)
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone, companyName, businessAddress, businessPhone, businessGstin } = req.body;
    if (!name || !email || !password || password.length < 6) {
      return res.status(400).json({ error: 'Name, valid email, and password (min 6 chars) are required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ error: 'User already exists with this email' });
    }

    const otp = generateOtp();
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role: 'owner',
      phone,
      companyName: companyName || 'Fleetora Logistics Pvt. Ltd.',
      businessAddress: businessAddress || 'Pune-Nashik Highway, Pimpri, Pune, Maharashtra',
      businessPhone: businessPhone || phone || '+91 98220 11223',
      businessGstin: businessGstin || '',
      isEmailVerified: false,
      emailVerificationOtp: otp,
      emailVerificationExpires: new Date(Date.now() + 15 * 60 * 1000)
    });

    user.businessId = user._id;
    await user.save();

    let verificationEmailSent = false;
    try {
      const mailRes = await sendRegistrationVerificationEmail({
        to: user.email,
        name: user.name,
        role: 'owner',
        otp
      });
      verificationEmailSent = Boolean(mailRes.sent);
    } catch (mailErr) {
      console.warn('[Fleetora Auth] Registration email error:', mailErr.message);
    }

    res.status(201).json({
      requiresVerification: true,
      email: user.email,
      name: user.name,
      verificationEmailSent,
      message: verificationEmailSent
        ? `Account created! Enter the 6-digit verification code sent to ${user.email} to log in.`
        : 'Account created! Verify your email with the OTP code to log in.'
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// @route POST /api/auth/verify-email (Verifies OTP and logs user in)
router.post('/verify-email', async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ error: 'Email and 6-digit verification code are required' });
    }
    const user = await User.findOne({ email: String(email).trim().toLowerCase() })
      .select('+emailVerificationOtp +emailVerificationExpires');
    if (!user) return res.status(404).json({ error: 'Account not found' });

    if (user.isEmailVerified) {
      return res.json({
        message: 'Email already verified',
        ...serializeUser(user, generateToken(user._id, user.role))
      });
    }

    if (!user.emailVerificationOtp || user.emailVerificationOtp !== String(otp).trim()) {
      return res.status(400).json({ error: 'Invalid verification code' });
    }
    if (!user.emailVerificationExpires || user.emailVerificationExpires < new Date()) {
      return res.status(400).json({ error: 'Verification code expired. Click Resend Code.' });
    }

    user.isEmailVerified = true;
    user.emailVerificationOtp = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();

    res.json({
      message: 'Email verified successfully!',
      ...serializeUser(user, generateToken(user._id, user.role))
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// @route POST /api/auth/resend-verification (Works by email or authenticated user)
router.post('/resend-verification', async (req, res) => {
  try {
    const emailInput = String(req.body?.email || '').trim().toLowerCase();
    if (!emailInput) return res.status(400).json({ error: 'Email address is required' });

    const user = await User.findOne({ email: emailInput }).select('+emailVerificationOtp +emailVerificationExpires');
    if (!user) return res.status(404).json({ error: 'Account not found' });
    if (user.isEmailVerified) {
      return res.json({ message: 'Email is already verified', isEmailVerified: true });
    }

    const otp = generateOtp();
    user.emailVerificationOtp = otp;
    user.emailVerificationExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const mailRes = await sendRegistrationVerificationEmail({
      to: user.email,
      name: user.name,
      role: user.role,
      otp
    });

    res.json({
      sent: Boolean(mailRes.sent),
      message: mailRes.sent
        ? `Verification code sent to ${user.email}`
        : 'Email service unavailable; check server EMAIL_USER/EMAIL_PASS.'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// @route POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!email) return res.status(400).json({ error: 'Email address is required' });

    const user = await User.findOne({ email }).select('+resetPasswordOtp +resetPasswordExpires');
    if (!user) {
      return res.status(404).json({ error: 'No account found with that email address' });
    }

    const otp = generateOtp();
    user.resetPasswordOtp = otp;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const mailRes = await sendPasswordResetOtpEmail({
      to: user.email,
      name: user.name,
      otp
    });

    res.json({
      sent: Boolean(mailRes.sent),
      message: mailRes.sent
        ? `Password reset OTP sent to ${user.email}`
        : 'Email credentials not configured on server.'
    });
  } catch (err) {
    res.status(500).json({ error: `Failed to send OTP email: ${err.message}` });
  }
});

// @route POST /api/auth/reset-password
router.post('/reset-password', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'Email, 6-digit OTP, and new password (min 6 chars) are required' });
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() })
      .select('+resetPasswordOtp +resetPasswordExpires');
    if (!user) return res.status(404).json({ error: 'Account not found' });

    if (!user.resetPasswordOtp || user.resetPasswordOtp !== String(otp).trim()) {
      return res.status(400).json({ error: 'Invalid OTP code' });
    }
    if (!user.resetPasswordExpires || user.resetPasswordExpires < new Date()) {
      return res.status(400).json({ error: 'OTP has expired. Request a new OTP.' });
    }

    user.password = newPassword;
    user.resetPasswordOtp = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ message: 'Password reset successful. You can now sign in.' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// @route POST /api/auth/login (Requires verified email for Owners; Owner-invited Drivers are pre-verified)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const user = await User.findOne({ email: String(email).trim().toLowerCase() });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (!user.isEmailVerified) {
      return res.status(403).json({
        error: 'Please verify your email address with the OTP code before signing in.',
        requiresVerification: true,
        email: user.email
      });
    }

    return res.json(serializeUser(user, generateToken(user._id, user.role)));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// @route GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  res.json(req.user);
});

// @route PUT /api/auth/profile (Includes Owner Business Name, Address, GSTIN, Phone & Logo)
router.put('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (req.body.name) user.name = String(req.body.name).trim();
    if (req.body.phone !== undefined) user.phone = String(req.body.phone).trim();
    if (user.role === 'owner') {
      if (req.body.companyName !== undefined) user.companyName = String(req.body.companyName).trim();
      if (req.body.businessAddress !== undefined) user.businessAddress = String(req.body.businessAddress).trim();
      if (req.body.businessPhone !== undefined) user.businessPhone = String(req.body.businessPhone).trim();
      if (req.body.businessGstin !== undefined) user.businessGstin = String(req.body.businessGstin).trim().toUpperCase();
      if (req.body.businessLogo !== undefined) user.businessLogo = String(req.body.businessLogo);
    }
    if (user.role === 'driver' && req.body.licenseNumber !== undefined) {
      user.licenseNumber = String(req.body.licenseNumber).trim();
    }
    await user.save();

    res.json(serializeUser(user));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// @route PUT /api/auth/password
router.put('/password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'Current password and new password (min 6 chars) are required' });
    }
    const user = await User.findById(req.user._id);
    if (!user || !(await user.matchPassword(currentPassword))) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }
    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// @route GET /api/auth/settings
router.get('/settings', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('+preferences.geminiApiKey');
    const savedKey = user?.preferences?.geminiApiKey || '';
    const activeKey = savedKey || process.env.GEMINI_API_KEY || '';
    res.json({
      defaultGstPercent: user?.preferences?.defaultGstPercent ?? 18,
      dieselPriceInr: user?.preferences?.dieselPriceInr ?? 92,
      geminiConfigured: Boolean(activeKey.trim()),
      geminiSource: savedKey ? 'user_settings' : process.env.GEMINI_API_KEY ? 'server_env' : 'none',
      geminiKeyMasked: activeKey ? `••••${activeKey.slice(-4)}` : '',
      smtpConfigured: isEmailConfigured(),
      orsConfigured: Boolean(process.env.ORS_API_KEY && process.env.ORS_API_KEY.trim())
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// @route PUT /api/auth/settings
router.put('/settings', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('+preferences.geminiApiKey');
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (!user.preferences) user.preferences = {};
    if (req.body.defaultGstPercent !== undefined) {
      user.preferences.defaultGstPercent = Math.max(0, Math.min(28, Number(req.body.defaultGstPercent) || 0));
    }
    if (req.body.dieselPriceInr !== undefined) {
      user.preferences.dieselPriceInr = Math.max(10, Number(req.body.dieselPriceInr) || 92);
    }
    if (user.role === 'owner' && req.body.geminiApiKey !== undefined) {
      user.preferences.geminiApiKey = String(req.body.geminiApiKey).trim();
    }
    await user.save();

    const activeKey = user.preferences.geminiApiKey || process.env.GEMINI_API_KEY || '';
    res.json({
      message: 'Settings saved successfully',
      defaultGstPercent: user.preferences.defaultGstPercent,
      dieselPriceInr: user.preferences.dieselPriceInr,
      geminiConfigured: Boolean(activeKey.trim()),
      geminiKeyMasked: activeKey ? `••••${activeKey.slice(-4)}` : ''
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// @route POST /api/auth/test-gemini
router.post('/test-gemini', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('+preferences.geminiApiKey');
    const apiKey = (req.body.geminiApiKey || user?.preferences?.geminiApiKey || process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return res.status(400).json({ error: 'No Gemini API key configured. Enter a key or set GEMINI_API_KEY in server/.env.' });
    }
    const gemRes = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      { contents: [{ parts: [{ text: 'Reply with: Fleetora Gemini Copilot Connected.' }] }] },
      { timeout: 8000 }
    );
    const reply = gemRes.data?.candidates?.[0]?.content?.parts?.[0]?.text || 'Connected';
    res.json({ ok: true, reply });
  } catch (err) {
    res.status(400).json({ error: err.response?.data?.error?.message || err.message });
  }
});

// @route GET /api/auth/drivers (Strictly scoped to Owner's own drivers)
router.get('/drivers', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const [drivers, trips] = await Promise.all([
      User.find({ role: 'driver', owner: req.user._id }).select('-password -preferences').sort({ createdAt: -1 }),
      Trip.find({ owner: req.user._id }).select('driver status sobrietyCheck.status')
    ]);

    const enriched = drivers.map((d) => {
      const driverTrips = trips.filter((t) => t.driver && t.driver.equals(d._id));
      return {
        ...d.toObject(),
        activeTrips: driverTrips.filter((t) => t.status === 'Assigned' || t.status === 'In-Transit').length,
        completedTrips: driverTrips.filter((t) => t.status === 'Delivered').length,
        safetyBlocks: driverTrips.filter((t) => t.sobrietyCheck?.status === 'Drunk').length
      };
    });

    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
