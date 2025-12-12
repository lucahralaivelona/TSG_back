// utils/time-utils.js
const dayjs = require('dayjs');

function formatDateISO(d) {
  return dayjs(d).format('YYYY-MM-DD');
}

function formatMonthISO(d) {
  return dayjs(d).format('YYYY-MM');
}

function parseTimeForDate(dateStr, timeStr) {
  // dateStr: 'YYYY-MM-DD', timeStr: 'HH:mm'
  return dayjs(dateStr + 'T' + timeStr + ':00');
}

module.exports = { formatDateISO, formatMonthISO, parseTimeForDate };
