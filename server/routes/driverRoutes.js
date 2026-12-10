const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const User = require('../models/User');
const Trip = require('../models/Trip');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { sendDriverInvitationEmail } = require('../utils/mailer');

function generateTempPassword() {
  return `Fl@${crypto.randomInt(100000, 999999)}`;
}

// GET all drivers belonging to the logged-in Business Owner
router.get('/', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const [drivers, trips] = await Promise.all([
      User.find(User.ownerDriversFilter(req.user._id)).select('-password -preferences').sort({ createdAt: -1 }),
      Trip.find({ owner: req.user._id }).select('driver status sobrietyCheck.status financials.driverEarning')
    ]);

    const enriched = drivers.map((d) => {
      const driverTrips = trips.filter((t) => t.driver && t.driver.equals(d._id));
      const completed = driverTrips.filter((t) => t.status === 'Delivered');
      return {
        ...d.toObject(),
        activeTrips: driverTrips.filter((t) => t.status === 'Assigned' || t.status === 'In-Transit').length,
        pendingApprovalTrips: driverTrips.filter((t) => t.status === 'Pending-Approval').length,
        completedTrips: completed.length,
        totalEarnings: completed.reduce((sum, t) => sum + (t.financials?.driverEarning || 0), 0),
        safetyBlocks: driverTrips.filter((t) => t.sobrietyCheck?.status === 'Drunk').length
      };
    });

    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CREATE driver under logged-in Business Owner & email credentials invitation
router.post('/', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const { name, email, phone, licenseNumber, password } = req.body;
    if (!name || !email) {
      return res.status(400).json({ error: 'Driver name and email are required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ error: 'An account already exists with this email' });
    }

    const plainPassword = password && password.length >= 6 ? String(password) : generateTempPassword();
    const driver = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: plainPassword,
      role: 'driver',
      owner: req.user._id,
      businessId: req.user._id,
      phone: phone || '+91 9876543210',
      licenseNumber: licenseNumber || 'MH14-PENDING',
      companyName: req.user.companyName || 'Fleetora Logistics',
      isEmailVerified: true
    });

    let inviteEmailSent = false;
    try {
      const mailRes = await sendDriverInvitationEmail({
        to: driver.email,
        driverName: driver.name,
        ownerName: req.user.name,
        companyName: req.user.companyName,
        password: plainPassword
      });
      inviteEmailSent = Boolean(mailRes.sent);
    } catch (mailErr) {
      console.warn('[Fleetora Driver Invite] Failed:', mailErr.message);
    }

    const safeDriver = driver.toObject();
    delete safeDriver.password;
    delete safeDriver.preferences;

    res.status(201).json({
      driver: safeDriver,
      inviteEmailSent,
      generatedPassword: password && password.length >= 6 ? undefined : plainPassword,
      message: inviteEmailSent
        ? `Driver created and login credentials emailed to ${driver.email}`
        : `Driver created (save password: ${plainPassword}). Configure EMAIL_USER/EMAIL_PASS to send email invites.`
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// UPDATE driver owned by logged-in Business Owner
router.put('/:id', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const driver = await User.findOne(User.ownerDriversFilter(req.user._id, { _id: req.params.id }));
    if (!driver) return res.status(404).json({ error: 'Driver not found under your business' });

    if (req.body.name) driver.name = String(req.body.name).trim();
    if (req.body.phone !== undefined) driver.phone = String(req.body.phone).trim();
    if (req.body.licenseNumber !== undefined) driver.licenseNumber = String(req.body.licenseNumber).trim();
    if (req.body.driverStatus && ['Active', 'Inactive'].includes(req.body.driverStatus)) {
      driver.driverStatus = req.body.driverStatus;
    }
    if (req.body.password && String(req.body.password).length >= 6) {
      driver.password = String(req.body.password);
    }

    await driver.save();
    const safeDriver = driver.toObject();
    delete safeDriver.password;
    delete safeDriver.preferences;
    res.json(safeDriver);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// RESEND invitation / reset credentials email to driver
router.post('/:id/resend-invite', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const driver = await User.findOne(User.ownerDriversFilter(req.user._id, { _id: req.params.id }));
    if (!driver) return res.status(404).json({ error: 'Driver not found under your business' });

    const newPassword = req.body.password && String(req.body.password).length >= 6
      ? String(req.body.password)
      : generateTempPassword();
    driver.password = newPassword;
    await driver.save();

    const mailRes = await sendDriverInvitationEmail({
      to: driver.email,
      driverName: driver.name,
      ownerName: req.user.name,
      companyName: req.user.companyName,
      password: newPassword
    });

    res.json({
      inviteEmailSent: Boolean(mailRes.sent),
      generatedPassword: newPassword,
      message: mailRes.sent
        ? `New login credentials emailed to ${driver.email}`
        : `Password reset to ${newPassword}. Configure email to deliver automatically.`
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE driver owned by logged-in Business Owner
router.delete('/:id', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const driver = await User.findOneAndDelete(User.ownerDriversFilter(req.user._id, { _id: req.params.id }));
    if (!driver) return res.status(404).json({ error: 'Driver not found under your business' });
    res.json({ message: 'Driver removed successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
