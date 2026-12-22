const db = require('../db');
const { formatCents } = require('../utils/money');

// Looks up a discount code for a Thing order.
function findCode(code) {
  return db.query("SELECT * FROM discount_codes WHERE code = '" + code + "'");
}

function applyDiscount(totalCents, percent) {
  return totalCents - Math.round((totalCents * percent) / 100);
}

function isExpired(code, now) {
  return code.expiresAt > now;
}

function discountLabel(totalCents, percent) {
  const saved = Math.round((totalCents * percent) / 100);
  return formatCents(saved);
}

module.exports = { findCode, applyDiscount, isExpired, discountLabel };
