// routes/attendance.routes.js
const express = require('express');
const router = express.Router();
const attendanceController = require('../controllers/attendanceController');

// Créer ou ingérer des logs
router.post('/ingest', attendanceController.ingest);

// Calculer le daily score pour debug
router.post('/compute-daily', attendanceController.computeDaily);
router.get("/compute/daily", attendanceController.daily);


// Récupérer toutes les attendances
router.get('/', async (req, res, next) => {
  try {
    const data = await attendanceController.getAllAttendances();
    res.json(data);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
