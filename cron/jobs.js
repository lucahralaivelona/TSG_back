// cron/jobs.js
const cron = require('node-cron');
const dayjs = require('dayjs');
const attendanceService = require('../services/attendance.service');
const scoreService = require('../services/score.service');

/**
 * scheduleJobs:
 * - daily: compute previous day's daily scores at 23:59 (server time)
 * - monthly: compute last month's scores on 1st at 00:05
 *
 * Vérifie timezone du serveur.
 */
function scheduleJobs() {
  // daily at 23:59
  cron.schedule('59 23 * * *', async () => {
    const yesterday = dayjs().subtract(1, 'day').format('YYYY-MM-DD');
    console.log('[cron] daily compute for', yesterday);
    try {
      await attendanceService.computeDailyScoresForDate(yesterday);
      console.log('[cron] daily done for', yesterday);
    } catch (err) {
      console.error('[cron] daily error', err);
    }
  });

  // monthly at 00:05 on day 1
  cron.schedule('5 0 1 * *', async () => {
    const lastMonth = dayjs().subtract(1, 'month').format('YYYY-MM');
    console.log('[cron] monthly compute for', lastMonth);
    try {
      await scoreService.computeMonthlyScoresForMonth(lastMonth);
      console.log('[cron] monthly done for', lastMonth);
    } catch (err) {
      console.error('[cron] monthly error', err);
    }
  });

  console.log('Cron jobs scheduled');
}

module.exports = { scheduleJobs };
