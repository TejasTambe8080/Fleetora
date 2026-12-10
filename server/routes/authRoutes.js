const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const axios = require('axios');
const User = require('../models/User');
const Trip = require('../models/Trip');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET || 'fleetora_secret_key_2026', {
    expiresIn: '7d'
  });
};

function serializeUser(user, token) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    licenseNumber: user.licenseNumber,
    companyName: user.companyName,
    ...(token ? { token } : {})
  };
}

// @route POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, phone, licenseNumber, companyName } = req.body;
    if (!name || !email || !password || password.length < 6) {
      return res.status(400).json({ error: 'Name, valid email, and password (min 6 chars) are required' });
    }

    const normalizedRole = role === 'driver' ? 'driver' : 'owner';
    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ error: 'User already exists with this email' });
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role: normalizedRole,
      phone,
      licenseNumber,
      companyName
    });

    res.status(201).json(serializeUser(user, generateToken(user._id, user.role)));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// @route POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const user = await User.findOne({ email: String(email).trim().toLowerCase() });
    if (user && (await user.matchPassword(password))) {
      return res.json(serializeUser(user, generateToken(user._id, user.role)));
    }
    res.status(401).json({ error: 'Invalid email or password' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// @route GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  res.json(req.user);
});

// @route PUT /api/auth/profile
router.put('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (req.body.name) user.name = String(req.body.name).trim();
    if (req.body.phone !== undefined) user.phone = String(req.body.phone).trim();
    if (user.role === 'owner' && req.body.companyName !== undefined) {
      user.companyName = String(req.body.companyName).trim();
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
      smtpConfigured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS),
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

// @route GET /api/auth/drivers (List registered drivers with live trip counts)
router.get('/drivers', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const [drivers, trips] = await Promise.all([
      User.find({ role: 'driver' }).select('-password -preferences').sort({ createdAt: -1 }),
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
