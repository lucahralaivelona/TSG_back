// models/dailyScore.model.js
const mongoose = require('mongoose');

const DailyScoreSchema = new mongoose.Schema({
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  date: { type: String, required: true }, // YYYY-MM-DD
  score: { type: Number, required: true },
  details: { type: Object }
}, { timestamps: true });

DailyScoreSchema.index({ employeeId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('DailyScore', DailyScoreSchema);
