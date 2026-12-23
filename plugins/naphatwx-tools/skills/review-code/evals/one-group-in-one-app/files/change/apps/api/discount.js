const MAX_PERCENT = 80;

function applyDiscount(totalCents, percent) {
  return totalCents - Math.round((totalCents * Math.min(percent, MAX_PERCENT)) / 100);
}

function isExpired(code, now) {
  return code.expiresAt > now;
}

function toSlug(name) {
  const lower = name.toLowerCase();
  const dashed = lower.replace(/[^a-z0-9]+/g, '-');
  return dashed.replace(/^-|-$/g, '');
}

function discountLink(thing) {
  return '/discounts/' + toSlug(thing.name);
}

module.exports = { applyDiscount, isExpired, discountLink };
