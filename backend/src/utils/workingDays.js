/**
 * Calculate working days between two dates, excluding weekends and public holidays.
 * @param {string} startDate - ISO date string (YYYY-MM-DD)
 * @param {string} endDate - ISO date string (YYYY-MM-DD)
 * @param {Array} publicHolidays - Array of { date: 'YYYY-MM-DD' }
 * @returns {number}
 */
function calculateWorkingDays(startDate, endDate, publicHolidays) {
  const holidaySet = new Set(publicHolidays.map((h) => h.date));
  let count = 0;
  const start = new Date(startDate);
  const end = new Date(endDate);

  // Normalize to avoid time zone issues
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);

  const current = new Date(start);
  while (current <= end) {
    const day = current.getDay(); // 0=Sun, 6=Sat
    const dateStr = current.toISOString().slice(0, 10);
    if (day !== 0 && day !== 6 && !holidaySet.has(dateStr)) {
      count++;
    }
    current.setDate(current.getDate() + 1);
  }
  return count;
}

module.exports = { calculateWorkingDays };
