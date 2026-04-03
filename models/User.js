// ============================================================
//  models/User.js — Task 6: MongoDB schema for users
// ============================================================
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username:     { type: String, required: true, unique: true, trim: true, minlength: 3, maxlength: 20 },
  email:        { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  lastLogin:    { type: Date },
  role:         { type: String, default: 'user', enum: ['user', 'admin'] },
}, { timestamps: true });

// Never return passwordHash in JSON responses
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.passwordHash;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
