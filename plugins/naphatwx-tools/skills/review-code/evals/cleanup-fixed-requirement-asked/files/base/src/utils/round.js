// Drops the satang: 1250 -> 1200.
function roundDownToBaht(cents) {
  return Math.floor(cents / 100) * 100;
}

module.exports = { roundDownToBaht };
