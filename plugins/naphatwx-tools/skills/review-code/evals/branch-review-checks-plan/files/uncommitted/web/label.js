function label(cents) {
  return (cents / 100).toFixed(2) + ' THB';
}

module.exports = { label };
