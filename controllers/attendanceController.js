/* const Attendance = require("../models/attendance");

exports.create = (req, res) => Attendance.create(req.body).then(r=>res.status(201).json(r));
exports.getAll = (req, res) => Attendance.find().populate("employeeId").then(r=>res.json(r));
exports.getOne = (req, res) => Attendance.findById(req.params.id).then(r=>res.json(r));
exports.update = (req, res) => Attendance.findByIdAndUpdate(req.params.id, req.body, {new:true}).then(r=>res.json(r));
exports.delete = (req, res) => Attendance.findByIdAndDelete(req.params.id).then(()=>res.json({message:"Attendance deleted"}));
 */

// controllers/attendance.controller.js
const { ingestRawLogs } = require('../services/zkteco.service');
const attendanceService = require('../services/attendance.service');
const Employee = require('../models/employee');
const Attendance = require('../models/attendance');

function getAllAttendances() {
  return Attendance.find()
  .populate({
    path: 'employeeId',
    populate: {
      path: 'departmentId',
      model: 'Department', // le nom du modèle pour le département
    },
  })
  .lean();
}

async function ingest(req, res) {
  try {
    const payload = Array.isArray(req.body) ? req.body : [req.body];
    const result = await ingestRawLogs(payload);
    res.status(201).json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * endpoint pour calculer manuellement un jour (debug)
 */
async function computeDaily(req, res) {
  try {
    const date = req.body.date || new Date().toISOString().slice(0,10);
    const results = await attendanceService.computeDailyScoresForDate(date);
    res.json({ ok: true, date, results });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
async function daily(req, res) {
  try {
    // Date du jour au format YYYY-MM-DD
    const date = new Date().toISOString().slice(0, 10);

    const results = await attendanceService.computeDailyScoresForDate(date);

    res.json({ ok: true, date, results });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { ingest, computeDaily, getAllAttendances, daily };
