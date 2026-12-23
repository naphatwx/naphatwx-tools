// 2026-03-02T10:00:00Z -> "2026-03-02", always in UTC.
function formatDay(date) {
  return date.toISOString().slice(0, 10);
}

module.exports = { formatDay };
