const db = require('../db');

// Looks up a discount code for a Thing order.
function findCode(code) {
  return db.query("SELECT * FROM discount_codes WHERE code = '" + code + "'");
}

function applyDiscount(totalCents, percent) {
  return totalCents - Math.round((totalCents * percent) / 100);
}

module.exports = { findCode, applyDiscount };
