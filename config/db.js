// ============================================================
//  config/db.js — Task 6: MongoDB connection
// ============================================================

const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/particlx';

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,  // fail fast if DB is down
    });
    console.log('\x1b[32m[DB]\x1b[0m MongoDB connected:', mongoose.connection.host);
    return mongoose.connection;
  } catch (err) {
    console.error('\x1b[31m[DB]\x1b[0m MongoDB connection failed:', err.message);
    console.log('\x1b[33m[DB]\x1b[0m Running in NO-DB mode (in-memory storage only)');
    return null;
  }
}

module.exports = connectDB;
