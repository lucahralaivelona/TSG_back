const mongoose = require("mongoose");

const ShiftSchema = new mongoose.Schema({
  name: { type: String, default: 'default' },
  startTime: { type: String, default: process.env.DEFAULT_SHIFT_START || '07:30' },
  endTime: { type: String, default: process.env.DEFAULT_SHIFT_END || '17:00' },
  lunchStart: { type: String, default: process.env.DEFAULT_LUNCH_START || '12:00' },
  lunchEnd: { type: String, default: process.env.DEFAULT_LUNCH_END || '13:00' }
}, { timestamps: true });

module.exports = mongoose.model("Shift", ShiftSchema);
