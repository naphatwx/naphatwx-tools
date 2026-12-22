// Formats an integer number of cents as a display string, e.g. 1250 -> "12.50 THB".
function formatCents(cents) {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return sign + Math.floor(abs / 100) + '.' + String(abs % 100).padStart(2, '0') + ' THB';
}

module.exports = { formatCents };
