require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const axios = require('axios');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { protect, authorizeRoles } = require('./middleware/authMiddleware');

const authRoutes = require('./routes/authRoutes');
const driverRoutes = require('./routes/driverRoutes');
const vehicleRoutes = require('./routes/vehicleRoutes');
const partyRoutes = require('./routes/partyRoutes');
const invoiceRoutes = require('./routes/invoiceRoutes');
const routeOptRoutes = require('./routes/routeOptRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

const User = require('./models/User');
const Vehicle = require('./models/Vehicle');
const Party = require('./models/Party');
const Invoice = require('./models/Invoice');
const Trip = require('./models/Trip');

const app = express();
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (
      !origin ||
      allowedOrigins.includes('*') ||
      allowedOrigins.includes(origin) ||
      origin.endsWith('.vercel.app') ||
      origin.endsWith('.onrender.com')
    ) {
      return callback(null, true);
    }
    return callback(new Error(`CORS blocked for origin: ${origin}`));
  }
}));
app.use(express.json({ limit: '15mb' }));
app.use(morgan('dev'));

app.get('/api/health', (req, res) => {
  const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const state = dbStates[mongoose.connection.readyState] || 'unknown';
  res.json({
    status: 'ok',
    service: 'Fleetora Backend ERP',
    database: state
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/drivers', driverRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/parties', partyRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/trips', routeOptRoutes);
app.use('/api/notifications', notificationRoutes);

// Owner Dashboard Account Management Summary + Khatabook Cashflow + Optional Gemini Executive Copilot
app.get('/api/dashboard/summary', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const ownerId = req.user._id;
    const [ownerDoc, vehicles, drivers, parties, invoices, trips] = await Promise.all([
      User.findById(ownerId).select('+preferences.geminiApiKey'),
      Vehicle.find({ owner: ownerId }).sort({ createdAt: -1 }),
      User.find({ role: 'driver', owner: ownerId }).select('-password -preferences').sort({ createdAt: -1 }),
      Party.find({ owner: ownerId }).sort({ createdAt: -1 }),
      Invoice.find({ owner: ownerId }),
      Trip.find({ owner: ownerId }).populate('vehicle').populate('supplier').populate('customer').sort({ createdAt: -1 })
    ]);

    const totalRevenue = invoices
      .filter((i) => i.invoiceType === 'Sales')
      .reduce((sum, i) => sum + i.grandTotal, 0);

    const youWillGet = parties
      .filter((p) => p.partyType === 'Customer')
      .reduce((sum, p) => sum + p.pendingBalance, 0);

    const youWillGive = parties
      .filter((p) => p.partyType === 'Supplier')
      .reduce((sum, p) => sum + p.pendingBalance, 0);

    const totalTripEarnings = trips.reduce((sum, t) => sum + (t.financials?.freightRevenue || 0), 0);
    const totalTripCollected = trips.reduce((sum, t) => sum + (t.financials?.paymentReceived || 0), 0);
    const totalTripExpenses = trips.reduce((sum, t) => {
      const logged = t.financials?.loggedExpensesTotal || 0;
      const estimated = (t.financials?.predictedFuelCost || 0) + (t.financials?.tollAndMiscCost || 0);
      return sum + (logged > 0 ? logged : estimated);
    }, 0);
    const netTripProfit = totalTripEarnings - totalTripExpenses;

    const safetyAlerts = trips.filter((t) => t.sobrietyCheck?.status === 'Drunk').length;

    let aiExecutiveBrief = `Fleetora Account Audit: ${vehicles.length} vehicles, ${drivers.length} drivers, ₹${youWillGet.toLocaleString('en-IN')} to collect, ₹${totalTripExpenses.toLocaleString('en-IN')} trip expenses, and ${safetyAlerts} driver safety alert(s).`;

    const geminiKey = (ownerDoc?.preferences?.geminiApiKey || process.env.GEMINI_API_KEY || '').trim();
    if (geminiKey) {
      try {
        const prompt = `As an AI Fleet & Logistics CFO, give a concise 2-sentence actionable insight for this transport business: Total Sales ₹${totalRevenue}, Customer Receivables ₹${youWillGet}, Supplier Payables ₹${youWillGive}, Trip Freight Earnings ₹${totalTripEarnings}, Trip Expenses ₹${totalTripExpenses}, Active Trips ${trips.length}, Driver Safety Alerts ${safetyAlerts}.`;
        const gemRes = await axios.post(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
          { contents: [{ parts: [{ text: prompt }] }] },
          { timeout: 5000 }
        );
        const text = gemRes.data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) aiExecutiveBrief = text;
      } catch (gErr) {
        console.warn('[Fleetora Dashboard] Gemini brief fallback:', gErr.message);
      }
    }

    const customers = parties.filter((p) => p.partyType === 'Customer');
    const suppliers = parties.filter((p) => p.partyType === 'Supplier');

    res.json({
      totalVehicles: vehicles.length,
      totalDrivers: drivers.length,
      totalCustomers: customers.length,
      totalSuppliers: suppliers.length,
      activeTrips: trips.filter((t) => t.status === 'In-Transit' || t.status === 'Assigned').length,
      pendingApprovals: trips.filter((t) => t.status === 'Pending-Approval').length,
      completedTrips: trips.filter((t) => t.status === 'Delivered').length,
      safetyAlerts,
      totalRevenue,
      totalReceivables: youWillGet,
      totalPayables: youWillGive,
      khatabook: {
        youWillGet,
        youWillGive,
        totalTripEarnings,
        totalTripCollected,
        totalTripExpenses,
        netTripProfit
      },
      aiExecutiveBrief,
      geminiEnabled: Boolean(geminiKey),
      vehicles: vehicles.slice(0, 8),
      drivers: drivers.slice(0, 8),
      customers: customers.slice(0, 8),
      suppliers: suppliers.slice(0, 8),
      recentTrips: trips.slice(0, 10)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Global error handler
app.use((err, req, res, next) => {
  const status = err.status || (err.name === 'MulterError' ? 400 : 500);
  res.status(status).json({ error: err.message || 'Internal server error' });
});

const PORT = Number(process.env.PORT) || 5000;
app.listen(PORT, () => console.log(`[Fleetora Server] Running on port ${PORT}`));

async function connectWithRetry() {
  const ok = await connectDB();
  if (!ok) {
    setTimeout(connectWithRetry, 15000);
  }
}
connectWithRetry();
