const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/fleetora');
    console.log(`[Fleetora DB] MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`[Fleetora DB] Connection Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
