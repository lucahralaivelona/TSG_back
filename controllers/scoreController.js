// controllers/score.controller.js
const scoreService = require('../services/score.service');

/**
 * compute monthly (manually)
 */
async function computeMonthly(req, res) {
  try {
    const month = req.body.month || new Date().toISOString().slice(0,7);
    const results = await scoreService.computeMonthlyScoresForMonth(month);
    res.json({ ok: true, month, results });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Contrôleur pour les totaux de l'employé
async function getEmployeeTotals(req, res) {
  try {
    const { employeeId } = req.params;
    const { useAggregate, detailed } = req.query;
    
    if (!employeeId) {
      return res.status(400).json({ error: "employeeId est requis" });
    }
    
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
}

module.exports = { computeMonthly, getEmployeeTotals };
