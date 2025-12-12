// models/monthlyScore.model.js
const mongoose = require('mongoose');

const MonthlyScoreSchema = new mongoose.Schema({
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  month: { type: String, required: true }, // YYYY-MM
  totalScore: { type: Number, required: true },
  rank: { type: Number },
  employeeOfMonth: { type: Boolean, default: false }
}, { timestamps: true });

MonthlyScoreSchema.index({ employeeId: 1, month: 1 }, { unique: true });

module.exports = mongoose.model('MonthlyScore', MonthlyScoreSchema);
