function isExpired(code, now) {
  return code.expiresAt < now;
}

module.exports = { isExpired };
