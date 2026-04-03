// ============================================================
//  models/Preset.js — Task 6: MongoDB schema for presets
// ============================================================
const mongoose = require('mongoose');

const presetSchema = new mongoose.Schema({
  name:      { type: String, required: true, trim: true, maxlength: 30 },
  template:  { type: String, required: true, enum: ['sphere','saturn','web','people','dna','galaxy'] },
  color:     { type: String, default: '#00ffcc' },
  speed:     { type: Number, default: 1.0, min: 0.1, max: 5.0 },
  count:     { type: Number, required: true, min: 100, max: 50000 },
  colorMode: { type: String, default: 'rainbow', enum: ['rainbow','mono','fire','ice'] },
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  isPublic:  { type: Boolean, default: false },
  updatedAt: { type: Date },
}, { timestamps: true });

// Index for fast lookup by user + name
presetSchema.index({ userId: 1, name: 1 }, { unique: true });
presetSchema.index({ template: 1 });

module.exports = mongoose.model('Preset', presetSchema);
