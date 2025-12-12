// scripts/generateFakeZKLogs.js
const mongoose = require("mongoose");
const RawAttendance = require("../models/attendance");
const Employee = require("../models/employee");

// Génère une Date avec heure + variation aléatoire
function randomTime(baseDate, hour, minute = 0, variance = 15) {
  const d = new Date(`${baseDate}T${hour}:${minute}:00`);
  d.setMinutes(d.getMinutes() + Math.floor(Math.random() * variance));
  return d;
}

// Génère les logs pour 1 employé sur 1 journée
async function generateDayLogsForEmployee(employee, dateStr) {
  const logs = [];

  // --------------------------
  // ARRIVÉE
  // --------------------------
  logs.push({
    employeeId: employee._id,
    recordTime: randomTime(dateStr, 8, 0, 40), // 07:50 - 08:40
  });

  // --------------------------
  // PAUSE MATIN (70% de chance)
  // --------------------------
  if (Math.random() < 0.7) {
    const out = randomTime(dateStr, 10, 0, 10);
    const back = new Date(out.getTime() + (5 + Math.floor(Math.random() * 15)) * 60000);
    logs.push({ employeeId: employee._id, recordTime: out });
    logs.push({ employeeId: employee._id, recordTime: back });
  }

  // --------------------------
  // PAUSE MIDI (toujours)
  // --------------------------
  logs.push({
    employeeId: employee._id,
    recordTime: randomTime(dateStr, 12, 0, 10),
  });
  logs.push({
    employeeId: employee._id,
    recordTime: randomTime(dateStr, 13, 0, 10),
  });

  // --------------------------
  // PAUSE APRÈS-MIDI (50% de chance)
  // --------------------------
  if (Math.random() < 0.5) {
    const out = randomTime(dateStr, 15, 0, 10);
    const back = new Date(out.getTime() + (5 + Math.floor(Math.random() * 15)) * 60000);
    logs.push({ employeeId: employee._id, recordTime: out });
    logs.push({ employeeId: employee._id, recordTime: back });
  }

  // --------------------------
  // DÉPART
  // --------------------------
  logs.push({
    employeeId: employee._id,
    recordTime: randomTime(dateStr, 16, 40, 50), // 16:40 - 17:30
  });

  // Sauvegarde Mongo
  await RawAttendance.insertMany(logs);
}

// Génère des logs pour tous les employés sur plusieurs jours
async function generateFakeZKLogs() {
  await mongoose.connect("mongodb://127.0.0.1:27017/yourdb"); // change si nécessaire

  const employees = await Employee.find({});
  if (employees.length === 0) {
    console.log("⚠️ Aucun employé trouvé. Ajoutez d'abord des employés.");
    process.exit();
  }

  const numberOfDays = 30; // génère 30 jours
  const today = new Date();

  for (const employee of employees) {
    for (let i = 0; i < numberOfDays; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);

      console.log(`✔️ Génération logs — ${employee.name} — ${dateStr}`);
      await generateDayLogsForEmployee(employee, dateStr);
    }
  }

  console.log("🎉 Simulation terminée ! Logs ZKTeco générés.");
  process.exit();
}

generateFakeZKLogs();
