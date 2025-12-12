// models/rawAttendance.model.js
const mongoose = require('mongoose');

/**
 * Stocke la ligne brute reçue du ZKTeco et référence l'employee via deviceUserId -> employeeId (après mapping)
 */
const RawAttendanceSchema = new mongoose.Schema({
  userSn: { type: Number, required: true }, // numéro interne du log ZK (pas l'id d'employé)
  deviceUserId: { type: String, required: true }, // identifiant stable de l'employé sur le device
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null }, // mapping vers Employee
  recordTime: { type: Date, required: true },
  ip: { type: String }
}, { timestamps: true });

RawAttendanceSchema.index({ deviceUserId: 1, recordTime: 1 });

module.exports = mongoose.model('RawAttendance', RawAttendanceSchema);
