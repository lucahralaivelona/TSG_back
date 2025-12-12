// services/score.service.js
/**
 * Agrège dailyScores pour produire monthlyScores et déterminer employee of the month.
 * Utilise upsert pour idempotence.
 */
const dayjs = require("dayjs");
const DailyScore = require("../models/dailyScore");
const MonthlyScore = require("../models/monthlyScore");
const Employee = require("../models/employee");
const mongoose = require("mongoose");

async function computeMonthlyScoresForMonth(monthStr) {
  const start = dayjs(monthStr + "-01")
    .startOf("month")
    .format("YYYY-MM-DD");
  const end = dayjs(monthStr + "-01")
    .endOf("month")
    .format("YYYY-MM-DD");

  // aggregate
  const agg = await DailyScore.aggregate([
    { $match: { date: { $gte: start, $lte: end } } },
    { $group: { _id: "$employeeId", totalScore: { $sum: "$score" } } },
    { $sort: { totalScore: -1 } },
  ]);

  let rank = 1;
  let bestEmployeeId = null;
  for (const item of agg) {
    const employeeId = item._id;
    const totalScore = item.totalScore;
    await MonthlyScore.findOneAndUpdate(
      { employeeId, month: monthStr },
      {
        $set: { totalScore, rank, updatedAt: new Date() },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true, new: true }
    );
    if (rank === 1) bestEmployeeId = employeeId;
    rank++;
  }

  // reset employeeOfMonth flags then set best
  await MonthlyScore.updateMany(
    { month: monthStr },
    { $set: { employeeOfMonth: false } }
  );
  if (bestEmployeeId) {
    await MonthlyScore.findOneAndUpdate(
      { employeeId: bestEmployeeId, month: monthStr },
      { $set: { employeeOfMonth: true } }
    );
  }

  // return ranking
  return agg.map((a, i) => ({
    rank: i + 1,
    employeeId: a._id,
    totalScore: a.totalScore,
  }));
}
// Fonction pour formater les grands nombres (ex: 1400 -> "1.4K")
function formatNumber(num) {
  if (num >= 1000) {
    const formatted = (num / 1000).toFixed(1);
    // Retirer le .0 si nécessaire
    return formatted.endsWith(".0")
      ? formatted.slice(0, -2) + "K"
      : formatted + "K";
  }
  return num.toString();
}

// Modifiez la fonction computeEmployeeTotalsAggregate :
async function computeEmployeeTotalsAggregate(employeeId) {
  try {
    // Convertir employeeId string en ObjectId
    const employeeObjectId = new mongoose.Types.ObjectId(employeeId);

    const result = await DailyScore.aggregate([
      { $match: { employeeId: employeeObjectId } }, // Utiliser ObjectId ici
      {
        $group: {
          _id: "$employeeId",
          totalScore: { $sum: "$score" },
          totalLate: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $ifNull: ["$details.breakdown.latePenalty", false] },
                    { $lt: ["$details.breakdown.latePenalty", 0] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          totalAbsence: {
            $sum: {
              $cond: [{ $eq: ["$score", -10] }, 1, 0],
            },
          },
          totalAnomalies: {
            $sum: {
              $cond: [
                { $ifNull: ["$details.anomalies", false] },
                { $size: "$details.anomalies" },
                0,
              ],
            },
          },
          totalRecords: { $sum: 1 },
          avgScore: { $avg: "$score" },
        },
      },
    ]);

    if (result.length === 0) {
      return {
        employeeId,
        totalScore: 0,
        formattedTotalScore: "0",
        totalLate: 0,
        totalAbsence: 0,
        totalAnomalies: 0,
        totalRecords: 0,
        averageScore: 0,
      };
    }

    const totals = result[0];
    const formattedTotalScore = formatNumber(totals.totalScore);

    return {
      employeeId,
      totalScore: totals.totalScore,
      formattedTotalScore,
      totalLate: totals.totalLate,
      totalAbsence: totals.totalAbsence,
      totalAnomalies: totals.totalAnomalies,
      totalRecords: totals.totalRecords,
      averageScore: totals.avgScore ? totals.avgScore.toFixed(2) : 0,
    };
  } catch (error) {
    throw new Error(`Erreur lors de l'agrégation: ${error.message}`);
  }
}

// Modifiez aussi la fonction computeEmployeeTotals :
async function computeEmployeeTotals(employeeId) {
  try {
    // Convertir employeeId string en ObjectId
    const employeeObjectId = new mongoose.Types.ObjectId(employeeId);

    // Récupérer tous les dailyScores de l'employé avec ObjectId
    const dailyScores = await DailyScore.find({ employeeId: employeeObjectId });

    // Le reste du code reste inchangé...
    let totalScore = 0;
    let totalLate = 0;
    let totalAbsence = 0;
    let totalAnomalies = 0;

    dailyScores.forEach((score) => {
      totalScore += score.score || 0;

      // Modifiez cette condition :
      if (
        score.details &&
        score.details.breakdown &&
        score.details.breakdown.latePenalty < 0
      ) {
        totalLate++;
      }

      if (score.score === -10) {
        totalAbsence++;
      }

      if (
        score.details &&
        score.details.anomalies &&
        score.details.anomalies.length > 0
      ) {
        totalAnomalies += score.details.anomalies.length;
      }
    });

    const formattedTotalScore = formatNumber(totalScore);

    return {
      employeeId,
      totalScore,
      formattedTotalScore,
      totalLate,
      totalAbsence,
      totalAnomalies,
      totalRecords: dailyScores.length,
      averageScore:
        dailyScores.length > 0
          ? (totalScore / dailyScores.length).toFixed(2)
          : 0,
    };
  } catch (error) {
    throw new Error(`Erreur lors du calcul des totaux: ${error.message}`);
  }
}

// Modifiez aussi getEmployeeDetailedStats si nécessaire :
async function getEmployeeDetailedStats(employeeId) {
  try {
    // Convertir employeeId string en ObjectId
    const employeeObjectId = new mongoose.Types.ObjectId(employeeId);

    const dailyScores = await DailyScore.find({ employeeId: employeeObjectId })
      .sort({ date: -1 })
      .limit(30);

    const totals = await computeEmployeeTotalsAggregate(employeeId);

    // Calculer les stats des 30 derniers jours
    let recentTotalScore = 0;
    let recentLate = 0;
    let recentAbsence = 0;

    dailyScores.forEach((score) => {
      recentTotalScore += score.score || 0;

      if (
        score.details &&
        score.details.breakdown &&
        score.details.breakdown.latePenalty < 0
      ) {
        recentLate++;
      }

      if (
        !score.details ||
        !score.details.checkIn ||
        score.details.checkIn === "" ||
        score.score <= -50
      ) {
        recentAbsence++;
      }
    });

    return {
      ...totals,
      recentStats: {
        period: "30 derniers jours",
        totalScore: recentTotalScore,
        formattedTotalScore: formatNumber(recentTotalScore),
        late: recentLate,
        absence: recentAbsence,
        daysCount: dailyScores.length,
        averageScore:
          dailyScores.length > 0
            ? (recentTotalScore / dailyScores.length).toFixed(2)
            : 0,
      },
      performanceTrend: recentTotalScore > 0 ? "positive" : "negative",
    };
  } catch (error) {
    throw new Error(
      `Erreur lors du calcul des statistiques détaillées: ${error.message}`
    );
  }
}
async function computeAllEmployeesTotals() {
  try {
    const result = await DailyScore.aggregate([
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
          totalAnomalies: {
            $sum: {
              $cond: [
                { $ifNull: ['$details.anomalies', false] },
                { $size: '$details.anomalies' },
                0
              ]
            }
          },
          totalRecords: { $sum: 1 },
          avgScore: { $avg: '$score' }
        }
      },
      { $sort: { totalScore: -1 } } // Trier par score décroissant
    ]);
    
    // Formater les résultats avec les noms d'employés si disponible
    const formattedResults = await Promise.all(
      result.map(async (item) => {
        let employeeName = "Inconnu";
        let employeeDetails = {};
        
        try {
          // Récupérer les infos de l'employé
          const employee = await Employee.findById(item._id);
          if (employee) {
            employeeName = employee.name || employee.fullName || `${employee.firstName} ${employee.lastName}` || "Inconnu";
            employeeDetails = {
              name: employeeName,
              email: employee.email,
              department: employee.department,
              position: employee.position
            };
          }
        } catch (error) {
          console.log(`Erreur récupération employé ${item._id}:`, error.message);
        }
        
        return {
          employeeId: item._id,
          employeeName,
          employeeDetails,
          totalScore: item.totalScore,
          formattedTotalScore: formatNumber(item.totalScore),
          totalLate: item.totalLate,
          totalAbsence: item.totalAbsence,
          totalAnomalies: item.totalAnomalies,
          totalRecords: item.totalRecords,
          averageScore: item.avgScore ? item.avgScore.toFixed(2) : 0,
          rank: 0 // À calculer après
        };
      })
    );
    
    // Ajouter le rang (classement)
    formattedResults.forEach((item, index) => {
      item.rank = index + 1;
    });
    
    return {
      totalEmployees: formattedResults.length,
      employees: formattedResults,
      summary: {
        totalRecords: formattedResults.reduce((sum, emp) => sum + emp.totalRecords, 0),
        totalAbsences: formattedResults.reduce((sum, emp) => sum + emp.totalAbsence, 0),
        totalLates: formattedResults.reduce((sum, emp) => sum + emp.totalLate, 0),
        overallAverageScore: formattedResults.length > 0 
          ? (formattedResults.reduce((sum, emp) => sum + emp.totalScore, 0) / formattedResults.length).toFixed(2)
          : 0
      }
    };
  } catch (error) {
    throw new Error(`Erreur lors du calcul des totaux pour tous les employés: ${error.message}`);
  }
}

/**
 * Version optimisée sans les détails des employés (plus rapide)
 */
async function computeAllEmployeesTotalsBasic() {
  try {
    const result = await DailyScore.aggregate([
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
          totalAnomalies: {
            $sum: {
              $cond: [
                { $ifNull: ['$details.anomalies', false] },
                { $size: '$details.anomalies' },
                0
              ]
            }
          },
          totalRecords: { $sum: 1 },
          avgScore: { $avg: '$score' }
        }
      },
      { $sort: { totalScore: -1 } }
    ]);
    
    const formattedResults = result.map((item, index) => ({
      employeeId: item._id,
      totalScore: item.totalScore,
      formattedTotalScore: formatNumber(item.totalScore),
      totalLate: item.totalLate,
      totalAbsence: item.totalAbsence,
      totalAnomalies: item.totalAnomalies,
      totalRecords: item.totalRecords,
      averageScore: item.avgScore ? item.avgScore.toFixed(2) : 0,
      rank: index + 1
    }));
    
    return {
      totalEmployees: formattedResults.length,
      employees: formattedResults,
      summary: {
        totalRecords: formattedResults.reduce((sum, emp) => sum + emp.totalRecords, 0),
        totalAbsences: formattedResults.reduce((sum, emp) => sum + emp.totalAbsence, 0),
        totalLates: formattedResults.reduce((sum, emp) => sum + emp.totalLate, 0)
      }
    };
  } catch (error) {
    throw new Error(`Erreur lors du calcul des totaux basiques: ${error.message}`);
  }
}

/**
 * Récupère le classement général des employés
 */
async function getEmployeesRanking(limit = 10) {
  try {
    const result = await DailyScore.aggregate([
      {
        $group: {
          _id: '$employeeId',
          totalScore: { $sum: '$score' },
          totalRecords: { $sum: 1 }
        }
      },
      { $sort: { totalScore: -1 } },
      { $limit: parseInt(limit) }
    ]);
    
    // Récupérer les noms des employés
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
    
    return {
      ranking,
      generatedAt: new Date().toISOString()
    };
  } catch (error) {
    throw new Error(`Erreur lors du calcul du classement: ${error.message}`);
  }
}
async function getEmployeeMonthlyHistory(employeeId) {
  try {
    const monthlyData = await DailyScore.aggregate([
      { $match: { employeeId: employeeId } },
      {
        $group: {
          _id: { $substr: ['$date', 0, 7] },
          totalScore: { $sum: '$score' },
          totalLate: { 
            $sum: { 
              $cond: [
                { $and: [
                  { $ifNull: ['$details.breakdown.latePenalty', false] },
                  { $lt: ['$details.breakdown.latePenalty', 0] } // ← CHANGÉ ICI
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
          daysCount: { $sum: 1 }
        }
      },
      { $sort: { '_id': -1 } }
    ]);
    
    // ... reste du code
  } catch (error) {
    throw new Error(`Erreur lors du calcul de l'historique mensuel: ${error.message}`);
  }
}
module.exports = { 
  computeMonthlyScoresForMonth,
  computeEmployeeTotals,
  computeEmployeeTotalsAggregate,
  getEmployeeDetailedStats,
  getEmployeeMonthlyHistory,
  computeAllEmployeesTotals,
  computeAllEmployeesTotalsBasic,
  getEmployeesRanking,
  formatNumber
};
