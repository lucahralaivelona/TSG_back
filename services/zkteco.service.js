// Service optimisé pour parser / ingérer les logs ZKTeco
const RawAttendance = require('../models/attendance');
const Employee = require('../models/employee');

/**
 * Ingest raw logs from ZKTeco (array of records)
 * - map deviceUserId -> employeeId en mémoire pour plus de performance
 * - insert en base
 */
async function ingestRawLogs(records) {
  if (!Array.isArray(records)) records = [records];

  // 1️⃣ Récupérer tous les employés avec leur deviceUserId
  const employees = await Employee.find({}, { deviceUserId: 1 });
  const employeeMap = {};
  employees.forEach(emp => {
    if (emp.deviceUserId != null) {
      employeeMap[String(emp.deviceUserId)] = emp._id;
    }
  });

  // 2️⃣ Préparer les documents à insérer
  const docs = records.map(r => {
    const deviceUserId = String(r.deviceUserId);
    return {
      userSn: r.userSn,
      deviceUserId,
      employeeId: employeeMap[deviceUserId] || null, // correspondance avec employé
      recordTime: new Date(r.recordTime),
      ip: r.ip
    };
  });

  // 3️⃣ Insertion en base
  if (docs.length) {
    await RawAttendance.insertMany(docs);
  }

  return { inserted: docs.length };
}

module.exports = { ingestRawLogs };
