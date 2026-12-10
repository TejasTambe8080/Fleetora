const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/fleetora';
  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000
    });
    console.log(`[Fleetora DB] MongoDB Connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error(`[Fleetora DB] Connection Error: ${error.message}`);
    console.error('[Fleetora DB] Tip: In MongoDB Atlas -> Network Access, whitelist 0.0.0.0/0 so Render can connect.');
    return false;
  }
};

module.exports = connectDB;
