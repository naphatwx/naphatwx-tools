const db = require('../db');

// Looks up a discount code for a Thing order.
function findCode(code) {
  return db.query("SELECT * FROM discount_codes WHERE code = '" + code + "'");
}

// The discount never goes above 80 percent of the total.
const MAX_PERCENT = 80;

function applyDiscount(totalCents, percent) {
  return totalCents - Math.round((totalCents * Math.min(percent, MAX_PERCENT)) / 100);
}

function isExpired(code, now) {
  return code.expiresAt < now;
}

module.exports = { findCode, applyDiscount, isExpired };
