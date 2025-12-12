// services/attendance.service.js
/**
 * Reconstruction des journées et calcul des daily scores.
 * Règles appliquées:
 * - Ignorer les badges pendant la pause déjeuner (lunchStart-lunchEnd)
 * - Détecter au maximum 1 pause matin (dans la fenêtre start->lunchStart) et 1 pause aprem (lunchEnd->end)
 * - Si aucune pause détectée -> pause = 0 (pas de malus)
 * - Si plusieurs pauses dans la même fenêtre -> prendre le premier out->in comme pause et signaler anomalie
 * - Upsert DailyScore (idempotence)
 */
const dayjs = require("dayjs");
const isSameOrAfter = require("dayjs/plugin/isSameOrAfter");
const isSameOrBefore = require("dayjs/plugin/isSameOrBefore");
const RawAttendance = require("../models/attendance");
const Employee = require("../models/employee");
const DailyScore = require("../models/dailyScore");
const Shift = require("../models/shift");
const { RULES } = require("../utils/scoringRules");
const { formatDateISO, parseTimeForDate } = require("../utils/timeUtils");
const PAUSE_MORNING_START = "09:30";
const PAUSE_MORNING_END = "12:00";

// Activer les plugins
dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);

async function getDefaultShift() {
  let shift = await Shift.findOne({});
  if (!shift) {
    shift = await Shift.create({});
  }
  return shift;
}

async function getRawForEmployeeAndDate(employee, dateStr) {
  const dayStart = dayjs(dateStr + "T00:00:00").toDate();
  const dayEnd = dayjs(dateStr + "T23:59:59").toDate();
  const recs = await RawAttendance.find({
    employeeId: employee._id,
    recordTime: { $gte: dayStart, $lte: dayEnd },
  })
    .sort({ recordTime: 1 })
    .lean();
  return recs;
}

function filterOutLunch(records, shift, dateStr) {
  return records.filter((r) => {
    const t = dayjs(r.recordTime);
    const lunchStart = parseTimeForDate(dateStr, shift.lunchStart);
    const lunchEnd = parseTimeForDate(dateStr, shift.lunchEnd);
    return !(t.isAfter(lunchStart) && t.isBefore(lunchEnd));
  });
}

/**
 * extractPause: dans une fenêtre (recordsWindow), renvoie premier out->in
 * on considère out = record[i], in = record[i+1] si in > out
 */
function extractPause(recordsWindow, dateStr) {
  if (!recordsWindow || recordsWindow.length < 2) return null;

  // Début et fin autorisés pour la pause matin
  const pauseStartLimit = parseTimeForDate(dateStr, PAUSE_MORNING_START);
  const pauseEndLimit = parseTimeForDate(dateStr, PAUSE_MORNING_END);

  // Filtrer uniquement les scans entre 09:30 et 12:00
  const filtered = recordsWindow.filter((r) => {
    const t = dayjs(r.recordTime);
    return t.isSameOrAfter(pauseStartLimit) && t.isSameOrBefore(pauseEndLimit);
  });

  if (filtered.length < 2) return null;

  // La première sortie (out) + première rentrée (back)
  const out = dayjs(filtered[0].recordTime);
  const back = dayjs(filtered[1].recordTime);

  const minutes = back.diff(out, "minute");

  if (minutes <= RULES.maxAcceptablePauseMin) {
    return { out, back, minutes };
  } else {
    return { out, back, minutes, anomaly: "pause_too_long" };
  }
}

function calcLatePenalty(shiftStart, checkIn) {
  if (!checkIn) return RULES.absence;
  const lateMin = checkIn.isAfter(shiftStart)
    ? checkIn.diff(shiftStart, "minute")
    : 0;
  for (const tier of RULES.late) {
    if (lateMin <= tier.maxMin) return tier.penalty;
  }
  return 0;
}

function calcEarlyLeavePenalty(shiftEnd, checkOut) {
  if (!checkOut) return RULES.absence;
  const earlyMin = checkOut.isBefore(shiftEnd)
    ? shiftEnd.diff(checkOut, "minute")
    : 0;
  if (earlyMin === 0) return 0;
  for (const tier of RULES.earlyLeave) {
    if (earlyMin <= tier.maxMin) return tier.penalty;
  }
  return 0;
}

function calcPausePenalty(pause, type) {
  if (!pause) return 0;
  const expected = RULES.pauseTolerance[type].expectedMin;
  const tol = RULES.pauseTolerance[type].tolMin;
  const over = pause.minutes - (expected + tol);
  if (over <= 0) return 0;
  for (const t of RULES.pausePenalty) {
    if (over <= t.maxOverMin) return t.penalty;
  }
  return 0;
}

/**
 * reconstructDayForEmployee - retourne checkIn, checkOut, pauses, anomalies
 */
function reconstructDay(records, shift, dateStr) {
  if (!records || records.length === 0)
    return {
      checkIn: null,
      checkOut: null,
      morningPause: null,
      afternoonPause: null,
      anomalies: [],
    };

  const nonLunch = filterOutLunch(records, shift, dateStr);
  if (nonLunch.length === 0)
    return {
      checkIn: null,
      checkOut: null,
      morningPause: null,
      afternoonPause: null,
      anomalies: [],
    };

  const shiftStart = parseTimeForDate(dateStr, shift.startTime);
  const shiftEnd = parseTimeForDate(dateStr, shift.endTime);
  const lunchStart = parseTimeForDate(dateStr, shift.lunchStart);
  const lunchEnd = parseTimeForDate(dateStr, shift.lunchEnd);

  const checkIn = dayjs(nonLunch[0].recordTime);
  const checkOut = dayjs(nonLunch[nonLunch.length - 1].recordTime);

  // morning: between shiftStart (inc) and lunchStart (inc)
  const morningWindow = nonLunch.filter((r) => {
    const t = dayjs(r.recordTime);
    return (
      t.isSameOrAfter(shiftStart) &&
      (t.isBefore(lunchStart) || t.isSame(lunchStart))
    );
  });

  // afternoon: between lunchEnd (inc) and end (or after end if late)
  const afternoonWindow = nonLunch.filter((r) => {
    const t = dayjs(r.recordTime);
    return (
      (t.isAfter(lunchEnd) || t.isSame(lunchEnd)) &&
      (t.isBefore(shiftEnd) || t.isSame(shiftEnd) || t.isAfter(shiftEnd))
    );
  });

  const morningPause = extractPause(morningWindow, dateStr);
  const afternoonPause = extractPause(afternoonWindow);

  const anomalies = [];

  // Prevent cumulation: if morning out exists and afternoon back exists but they form a single huge block -> anomaly
  if (morningPause && afternoonPause) {
    const combined = afternoonPause.back.diff(morningPause.out, "minute");
    if (combined > shiftEnd.diff(shiftStart, "minute"))
      anomalies.push("pauses_cumulated");
  }

  return { checkIn, checkOut, morningPause, afternoonPause, anomalies };
}

/**
 * computeDailyScoreForEmployeeDate
 */
async function computeDailyScoreForEmployeeDate(employee, dateStr) {
  const shift = await getDefaultShift();
  const records = await getRawForEmployeeAndDate(employee, dateStr);
  const day = reconstructDay(records, shift, dateStr);

  const shiftStart = parseTimeForDate(dateStr, shift.startTime);
  const shiftEnd = parseTimeForDate(dateStr, shift.endTime);
  let details = {
    checkIn: day.checkIn ? day.checkIn.format("YYYY-MM-DD HH:mm:ss") : null,
    checkOut: day.checkOut ? day.checkOut.format("YYYY-MM-DD HH:mm:ss") : null,
    morningPause: day.morningPause
      ? {
          minutes: day.morningPause.minutes,
          out: day.morningPause.out.format("YYYY-MM-DD HH:mm:ss"),
          back: day.morningPause.back.format("YYYY-MM-DD HH:mm:ss"),
        }
      : null,
    afternoonPause: day.afternoonPause
      ? {
          minutes: day.afternoonPause.minutes,
          out: day.afternoonPause.out.format("YYYY-MM-DD HH:mm:ss"),
          back: day.afternoonPause.back.format("YYYY-MM-DD HH:mm:ss"),
        }
      : null,
    anomalies: day.anomalies || [],
  };

  let score = 0;

  if (!day.checkIn || !day.checkOut) {
    // absence total
    if (!day.checkIn && !day.checkOut) {
      score = RULES.absence;
      details.reason = "absent";
    } else {
      // partial: apply half absence penalty each missing
      score = 0;
      if (!day.checkIn) score += RULES.absence / 2;
      if (!day.checkOut) score += RULES.absence / 2;
      details.reason = "partial_absence";
    }
  } else {
    const latePenalty = calcLatePenalty(shiftStart, day.checkIn);
    const earlyPenalty = calcEarlyLeavePenalty(shiftEnd, day.checkOut);
    const morningPausePenalty = calcPausePenalty(day.morningPause, "morning");
    const afternoonPausePenalty = calcPausePenalty(
      day.afternoonPause,
      "afternoon"
    );

    let anomalyPenalty = 0;
    if ((day.anomalies || []).includes("pauses_cumulated")) anomalyPenalty -= 3;
    if (
      (day.morningPause && day.morningPause.anomaly === "pause_too_long") ||
      (day.afternoonPause && day.afternoonPause.anomaly === "pause_too_long")
    ) {
      anomalyPenalty -= 3;
    }

    score =
      latePenalty +
      earlyPenalty +
      morningPausePenalty +
      afternoonPausePenalty +
      anomalyPenalty;
    details.breakdown = {
      latePenalty,
      earlyPenalty,
      morningPausePenalty,
      afternoonPausePenalty,
      anomalyPenalty,
    };
  }

  // upsert DailyScore
  await DailyScore.findOneAndUpdate(
    { employeeId: employee._id, date: dateStr },
    {
      $set: { score, details, updatedAt: new Date() },
      $setOnInsert: {
        employeeId: employee._id,
        date: dateStr,
        createdAt: new Date(),
      },
    },
    { upsert: true, new: true }
  );

  return { employeeId: employee._id, date: dateStr, score, details };
}

/**
 * computeDailyScoresForDate: pour tous les employés
 */
async function computeDailyScoresForDate(dateStr) {
  const employees = await Employee.find({}).lean();
  const results = [];
  for (const emp of employees) {
    const r = await computeDailyScoreForEmployeeDate(emp, dateStr);
    results.push(r);
  }
  return results;
}
async function getScoresForEmployee(employeeId, startDateStr, endDateStr = startDateStr) {
  // Utiliser directement les chaînes de caractères pour la date
  const startDate = startDateStr; // La date dans la collection est sous forme de chaîne
  const endDate = endDateStr;

  console.log('Employee ID:', employeeId);
  console.log('Start Date:', startDate);
  console.log('End Date:', endDate);

  // Requête MongoDB pour obtenir les scores de l'employé dans la plage de dates
  const scores = await DailyScore.find({
    employeeId: employeeId,
    date: { $gte: startDate, $lte: endDate }, // Comparer directement les chaînes de caractères
  }).lean();

  console.log('Scores found:', scores);

  return scores;
}


module.exports = {
  computeDailyScoreForEmployeeDate,
  computeDailyScoresForDate,
  reconstructDay,
  getScoresForEmployee // exporté pour tests
};
