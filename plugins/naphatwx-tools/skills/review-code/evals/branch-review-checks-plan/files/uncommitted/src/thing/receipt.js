// Text shown on the receipt for a Thing order.
function receiptLine(savedCents) {
  return 'You saved ' + (savedCents / 100).toFixed(2) + ' THB';
}

module.exports = { receiptLine };
