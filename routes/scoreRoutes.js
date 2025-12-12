// routes/score.routes.js
const express = require('express');
const router = express.Router();
const { computeMonthly } = require('../controllers/scoreController');
const { getScoresForEmployee } = require('../services/attendance.service');
// Route de debug temporaire
router.get('/debug/test-data', async (req, res) => {
  try {
    const DailyScore = require('../models/dailyScore');
    const mongoose = require('mongoose');
    
    // 1. Compter tous les dailyScores
    const totalCount = await DailyScore.countDocuments();
    
    // 2. Trouver un employeeId qui a des données
    const employeeWithData = await DailyScore.aggregate([
      { $group: { _id: "$employeeId", count: { $sum: 1 } } },
      { $match: { count: { $gt: 0 } } },
      { $limit: 1 }
    ]);
    
    // 3. Vérifier l'employé spécifique
    const specificEmployee = await DailyScore.find({ 
      employeeId: new mongoose.Types.ObjectId("692da1233bad4bb61a8cee19") 
    });
    
    // 4. Voir quelques dailyScores au hasard
    const randomSamples = await DailyScore.find().limit(3);
    
    res.json({
      totalDailyScores: totalCount,
      employeeWithData: employeeWithData[0] || "Aucun employé avec des données",
      specificEmployeeCount: specificEmployee.length,
      specificEmployeeIds: specificEmployee.map(d => d._id),
      randomSamples: randomSamples.map(s => ({
        _id: s._id,
        employeeId: s.employeeId,
        date: s.date,
        score: s.score
      }))
    });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
router.post('/compute/monthly', computeMonthly);
// Route pour les totaux de l'employé
router.get('/employee/:employeeId/totals', async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { useAggregate, detailed } = req.query;
    
    if (!employeeId) {
      return res.status(400).json({ error: "employeeId est requis" });
    }
    
    const scoreService = require('../services/score.service');
    let data;
    
    if (detailed === 'true') {
      data = await scoreService.getEmployeeDetailedStats(employeeId);
    } else if (useAggregate === 'true') {
      data = await scoreService.computeEmployeeTotalsAggregate(employeeId);
    } else {
      data = await scoreService.computeEmployeeTotals(employeeId);
    }
    
    res.json({
      ok: true,
      employeeId,
      data,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
router.get('/compute/:employeeId/scores', async (req, res) => {
  const { employeeId } = req.params;
  const { startDate, endDate } = req.query;

  if (!startDate) {
    return res.status(400).json({ error: "startDate is required" });
  }

  try {
    // Vérifier si endDate est fourni, sinon utiliser startDate
    const scores = await getScoresForEmployee(employeeId, startDate, endDate || startDate);
    res.json(scores);
  } catch (error) {
    console.error('Error retrieving scores:', error);
    res.status(500).json({ error: "An error occurred while retrieving scores." });
  }
});
// Route pour tous les employés
router.get('/all/totals', async (req, res) => {
  try {
    const { basic, limit } = req.query;
    const scoreService = require('../services/score.service');
    
    let data;
    if (basic === 'true') {
      data = await scoreService.computeAllEmployeesTotalsBasic();
    } else {
      data = await scoreService.computeAllEmployeesTotals();
    }
    
    // Si une limite est spécifiée, limiter les résultats
    if (limit && !isNaN(limit)) {
      data.employees = data.employees.slice(0, parseInt(limit));
      data.totalEmployees = data.employees.length;
    }
    
    res.json({
      ok: true,
      data,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Route pour le classement (top employés)
router.get('/ranking', async (req, res) => {
  try {
    const { limit } = req.query;
    const scoreService = require('../services/score.service');
    
    const data = await scoreService.getEmployeesRanking(limit || 10);
    
    res.json({
      ok: true,
      data,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Route pour les statistiques globales
router.get('/global-stats', async (req, res) => {
  try {
    const scoreService = require('../services/score.service');
    
    // Utiliser la version basique pour plus de rapidité
    const data = await scoreService.computeAllEmployeesTotalsBasic();
    
    // Statistiques supplémentaires
    const globalStats = {
      totalEmployees: data.totalEmployees,
      totalDailyScores: data.summary.totalRecords,
      averageScorePerEmployee: data.totalEmployees > 0 
        ? (data.employees.reduce((sum, emp) => sum + emp.totalScore, 0) / data.totalEmployees).toFixed(2)
        : 0,
      totalAbsences: data.summary.totalAbsences,
      totalLates: data.summary.totalLates,
      bestEmployee: data.employees[0] || null,
      worstEmployee: data.employees[data.employees.length - 1] || null,
      averageAbsencesPerEmployee: (data.summary.totalAbsences / data.totalEmployees).toFixed(2),
      averageLatesPerEmployee: (data.summary.totalLates / data.totalEmployees).toFixed(2)
    };
    
    res.json({
      ok: true,
      data: globalStats,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// Dans routes/score.routes.js, ajoutez :

// Route pour les totaux filtrés par période
router.get('/all/totals/period', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({ error: "startDate et endDate sont requis" });
    }
    
    const DailyScore = require('../models/dailyScore');
    const mongoose = require('mongoose');
    
    const result = await DailyScore.aggregate([
      { 
        $match: { 
          date: { 
            $gte: startDate,
            $lte: endDate
          }
        } 
      },
      {
        $group: {
          _id: '$employeeId',
          totalScore: { $sum: '$score' },
          totalLate: { 
            $sum: { 
              $cond: [
                { $and: [
                  { $ifNull: ['$details.breakdown.latePenalty', false] },
                  { $lt: ['$details.breakdown.latePenalty', 0] }
                ]}, 
                1, 
                0 
              ] 
            } 
          },
          totalAbsence: { 
            $sum: { 
              $cond: [
                { $eq: ['$score', -10] }, 
                1, 
                0 
              ] 
            } 
          },
          totalRecords: { $sum: 1 }
        }
      },
      { $sort: { totalScore: -1 } }
    ]);
    
    // Ajouter les noms d'employés et le rang
    const Employee = require('../models/employee');
    const employees = await Promise.all(
      result.map(async (item, index) => {
        let employeeName = "Inconnu";
        try {
          const employee = await Employee.findById(item._id);
          if (employee) {
            employeeName = employee.name || employee.fullName || `${employee.firstName} ${employee.lastName}` || "Inconnu";
          }
        } catch (error) {
          // Ignorer l'erreur
        }
        
        return {
          employeeId: item._id,
          employeeName,
          totalScore: item.totalScore,
          formattedTotalScore: formatNumber(item.totalScore),
          totalLate: item.totalLate,
          totalAbsence: item.totalAbsence,
          totalRecords: item.totalRecords,
          averageScore: item.totalRecords > 0 ? (item.totalScore / item.totalRecords).toFixed(2) : 0,
          rank: index + 1
        };
      })
    );
    
    res.json({
      ok: true,
      data: {
        totalEmployees: employees.length,
        employees,
        summary: {
          totalRecords: result.reduce((sum, emp) => sum + emp.totalRecords, 0),
          totalAbsences: result.reduce((sum, emp) => sum + emp.totalAbsence, 0),
          totalLates: result.reduce((sum, emp) => sum + emp.totalLate, 0)
        }
      },
      period: { startDate, endDate },
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Route pour le classement filtré
router.get('/ranking', async (req, res) => {
  try {
    const { startDate, endDate, limit = 10 } = req.query;
    
    const matchStage = {};
    if (startDate && endDate) {
      matchStage.date = { $gte: startDate, $lte: endDate };
    }
    
    const DailyScore = require('../models/dailyScore');
    const Employee = require('../models/employee');
    
    const pipeline = [
      { $match: matchStage },
      {
        $group: {
          _id: '$employeeId',
          totalScore: { $sum: '$score' },
          totalRecords: { $sum: 1 }
        }
      },
      { $sort: { totalScore: -1 } },
      { $limit: parseInt(limit) }
    ];
    
    const result = await DailyScore.aggregate(pipeline);
    
    const ranking = await Promise.all(
      result.map(async (item, index) => {
        let employeeName = "Inconnu";
        try {
          const employee = await Employee.findById(item._id);
          if (employee) {
            employeeName = employee.name || employee.fullName || `${employee.firstName} ${employee.lastName}` || "Inconnu";
          }
        } catch (error) {
          // Ignorer l'erreur
        }
        
        return {
          rank: index + 1,
          employeeId: item._id,
          employeeName,
          totalScore: item.totalScore,
          formattedTotalScore: formatNumber(item.totalScore),
          totalRecords: item.totalRecords,
          averageScore: item.totalRecords > 0 ? (item.totalScore / item.totalRecords).toFixed(2) : 0
        };
      })
    );
    
    res.json({
      ok: true,
      data: {
        ranking,
        period: { startDate, endDate },
        generatedAt: new Date().toISOString()
      }
    });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// Route pour les tendances temporelles
router.get('/time-trend', async (req, res) => {
  try {
    const { startDate, endDate, groupBy = 'day' } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({ 
        error: "startDate et endDate sont requis" 
      });
    }
    
    const DailyScore = require('../models/dailyScore');
    
    // Déterminer le grouping en fonction de la période
    let groupStage = {};
    const diffDays = Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24));
    
    if (diffDays > 90) {
      // Si > 90 jours, grouper par mois
      groupStage = { $substr: ['$date', 0, 7] }; // YYYY-MM
    } else if (diffDays > 30) {
      // Si > 30 jours, grouper par semaine
      groupStage = {
        $concat: [
          { $substr: ['$date', 0, 4] }, // Année
          '-W',
          { 
            $toString: { 
              $ceil: { 
                $divide: [
                  { $toInt: { $substr: ['$date', 8, 2] } }, // Jour
                  7
                ]
              }
            }
          }
        ]
      };
    } else {
      // Sinon, grouper par jour
      groupStage = '$date';
    }
    
    const aggregation = await DailyScore.aggregate([
      {
        $match: {
          date: { 
            $gte: startDate,
            $lte: endDate
          }
        }
      },
      {
        $group: {
          _id: groupStage,
          totalRecords: { $sum: 1 },
          presentCount: {
            $sum: {
              $cond: [
                { $and: [
                  { $ne: ['$score', -10] },
                  { $ifNull: ['$details.checkIn', false] }
                ]},
                1,
                0
              ]
            }
          },
          absentCount: {
            $sum: {
              $cond: [
                { $or: [
                  { $eq: ['$score', -10] },
                  { $not: { $ifNull: ['$details.checkIn', false] } }
                ]},
                1,
                0
              ]
            }
          },
          lateCount: {
            $sum: {
              $cond: [
                { $and: [
                  { $ifNull: ['$details.breakdown.latePenalty', false] },
                  { $lt: ['$details.breakdown.latePenalty', 0] }
                ]},
                1,
                0
              ]
            }
          },
          avgScore: { $avg: '$score' }
        }
      },
      { $sort: { _id: 1 } }
    ]);
    
    // Formater les données pour le chart
    const labels = aggregation.map(item => item._id);
    const presenceData = aggregation.map(item => {
      const total = item.totalRecords || 1;
      return Math.round((item.presentCount / total) * 100);
    });
    const absenceData = aggregation.map(item => item.absentCount || 0);
    const lateData = aggregation.map(item => item.lateCount || 0);
    
    res.json({
      ok: true,
      data: {
        labels,
        series: [
          {
            name: "Taux de présence",
            data: presenceData
          },
          {
            name: "Absences",
            data: absenceData
          },
          {
            name: "Retards",
            data: lateData
          }
        ],
        period: {
          startDate,
          endDate,
          days: diffDays,
          groupBy: diffDays > 90 ? 'month' : diffDays > 30 ? 'week' : 'day'
        }
      },
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Erreur time-trend:', error);
    res.status(500).json({ error: error.message });
  }
});

// Fonction utilitaire pour formater les nombres
function formatNumber(num) {
  if (num >= 1000) {
    const formatted = (num / 1000).toFixed(1);
    return formatted.endsWith('.0') ? formatted.slice(0, -2) + 'K' : formatted + 'K';
  }
  return num.toString();
}

module.exports = router;
