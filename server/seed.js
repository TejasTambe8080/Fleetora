require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Vehicle = require('./models/Vehicle');
const Party = require('./models/Party');
const Invoice = require('./models/Invoice');
const Trip = require('./models/Trip');
const Notification = require('./models/Notification');

async function upsertUser(email, data) {
  let user = await User.findOne({ email });
  if (!user) user = new User({ email, ...data });
  else Object.assign(user, data);
  await user.save();
  return user;
}

async function seed() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/fleetora');

  const owner = await upsertUser('owner@fleetora.demo', {
    name: 'Fleetora Demo Owner',
    password: 'Fleetora2026!',
    role: 'owner',
    phone: '+91 98220 11223',
    companyName: 'Fleetora Logistics Pvt. Ltd.',
    businessAddress: 'Pune-Nashik Highway, Pimpri, Pune, Maharashtra - 411018',
    businessPhone: '+91 98220 11223',
    businessGstin: '27AABCF1429B1Z5',
    isEmailVerified: true
  });
  owner.businessId = owner._id;
  await owner.save();

  const driver = await upsertUser('driver@fleetora.demo', {
    name: 'Ramesh Patil',
    password: 'Fleetora2026!',
    role: 'driver',
    owner: owner._id,
    businessId: owner._id,
    companyName: owner.companyName,
    phone: '+91 98220 44556',
    licenseNumber: 'MH14-2023004511',
    isEmailVerified: true
  });

  const vehicle1 = await Vehicle.findOneAndUpdate(
    { registrationNumber: 'MH12AB1234' },
    {
      $set: {
        owner: owner._id,
        registrationNumber: 'MH12AB1234',
        modelName: 'Tata Prima 4028',
        vehicleType: 'Truck',
        dimensions: { heightMeters: 3.6, widthMeters: 2.4, lengthMeters: 8.5 },
        weightSpecs: { tareWeightTons: 8, maxPayloadTons: 18 },
        odometerKm: 58500,
        daysSinceLastService: 45,
        fuelEfficiencyKmpl: 4.5,
        status: 'Assigned'
      }
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await Vehicle.findOneAndUpdate(
    { registrationNumber: 'MH14HV9090' },
    {
      $set: {
        owner: owner._id,
        registrationNumber: 'MH14HV9090',
        modelName: 'Volvo FH16 High-Cube Trailer',
        vehicleType: 'Trailer',
        dimensions: { heightMeters: 4.2, widthMeters: 2.55, lengthMeters: 11.5 },
        weightSpecs: { tareWeightTons: 11, maxPayloadTons: 26 },
        odometerKm: 32400,
        daysSinceLastService: 22,
        fuelEfficiencyKmpl: 3.8,
        status: 'Available'
      }
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const customer = await Party.findOneAndUpdate(
    { owner: owner._id, name: 'Demo Construction Supplies' },
    {
      $set: {
        partyType: 'Customer',
        phone: '+91 98765 43210',
        email: 'billing@democonstruction.in',
        gstin: '27AABCD1234E1Z5',
        address: 'Pimpri, Pune, Maharashtra',
        totalBilled: 118000,
        totalPaid: 50000,
        pendingBalance: 68000,
        orderCount: 3
      }
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await Party.findOneAndUpdate(
    { owner: owner._id, name: 'Demo Building Materials' },
    {
      $set: {
        partyType: 'Supplier',
        phone: '+91 98765 43211',
        email: 'accounts@demomaterials.in',
        address: 'Chakan, Pune, Maharashtra',
        totalBilled: 42000,
        totalPaid: 25000,
        pendingBalance: 17000
      }
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await Invoice.findOneAndUpdate(
    { invoiceNumber: 'FLT-DEMO-001' },
    {
      $setOnInsert: {
        owner: owner._id,
        invoiceNumber: 'FLT-DEMO-001',
        invoiceType: 'Sales',
        party: customer._id,
        vehicle: vehicle1._id,
        items: [{ description: 'Freight delivery — Red Clay Bricks', quantity: 1, unit: 'Trip', rate: 100000, amount: 100000 }],
        subTotal: 100000,
        gstPercent: 18,
        gstAmount: 18000,
        grandTotal: 118000,
        paidAmount: 50000,
        balanceDue: 68000,
        paymentStatus: 'Partial',
        paymentHistory: [{ amount: 50000, mode: 'UPI' }],
        deliveryAddress: customer.address
      }
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const demoTrip = await Trip.findOneAndUpdate(
    { tripCode: 'TRP-DEMO-001' },
    {
      $setOnInsert: {
        owner: owner._id,
        tripCode: 'TRP-DEMO-001',
        driver: driver._id,
        driverName: driver.name,
        driverPhone: driver.phone,
        vehicle: vehicle1._id,
        customer: customer._id,
        origin: { name: 'Chaufula Brick Yard, Pune', lat: 18.4981, lng: 74.2815 },
        destination: { name: 'Pimpri Construction Site, Pune', lat: 18.6298, lng: 73.7997 },
        liveGps: { lat: 18.4981, lng: 74.2815, progressPercent: 0 },
        cargoDescription: 'Red Clay Bricks (4000 Units)',
        cargoWeightTons: 12,
        grossVehicleWeightTons: 20,
        distanceKm: 56.4,
        routeValidation: {
          isSafeForVehicle: true,
          roadStatus: 'CAUTION_BYPASS',
          corridorName: 'NH-65 & Pune Bypass HGV Corridor',
          estimatedDurationHrs: 1.25,
          warnings: ['AXLE/WEIGHT LIMIT (18.0T): Gross weight (20.0T) diverted from old city bridge to NH Freight Corridor.'],
          restrictedZones: [
            {
              name: 'Weight-Restricted Urban Bridge',
              lat: 18.531,
              lng: 74.161,
              limitType: 'Max Gross Weight',
              limitValue: '18.0 T',
              vehicleValue: '20.0 T',
              bypassed: true
            }
          ],
          routeCoordinates: [
            [18.4981, 74.2815],
            [18.515, 74.12],
            [18.555, 73.94],
            [18.6298, 73.7997]
          ]
        },
        cameraRequest: { pending: true, requestedAt: new Date() },
        expenses: [
          { category: 'Diesel', amount: 1400, note: 'Initial fuel fill at Chaufula', addedByName: 'Fleetora Demo Owner' },
          { category: 'Toll', amount: 350, note: 'NH-65 Toll Plaza', addedByName: 'Ramesh Patil' }
        ],
        financials: {
          freightRevenue: 18000,
          driverEarning: 2200,
          paymentReceived: 8000,
          predictedFuelLiters: 14.2,
          predictedFuelCost: 1306,
          tollAndMiscCost: 1200,
          loggedExpensesTotal: 1750,
          estimatedNetProfit: 15494
        },
        status: 'Assigned'
      }
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const existingNotif = await Notification.findOne({ recipient: driver._id, relatedTrip: demoTrip._id });
  if (!existingNotif) {
    await Notification.create({
      recipient: driver._id,
      sender: owner._id,
      type: 'task_assigned',
      title: 'New Trip Assigned: TRP-DEMO-001',
      message: 'Chaufula Brick Yard → Pimpri Construction Site (56.4 km). Complete AI camera sobriety verification to start.',
      relatedTrip: demoTrip._id
    });
  }

  console.log('Seeded demo accounts, vehicles, parties, invoice, trip expenses, and sample trip.');
}

seed()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
