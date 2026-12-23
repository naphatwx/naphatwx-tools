const REMINDER_CHANNEL = 'sms';
const REMINDER_FEE_CENTS = 8000;

function toDayString(value) {
  const year = value.getUTCFullYear();
  const month = String(value.getUTCMonth() + 1).padStart(2, '0');
  const day = String(value.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function oldReminderText(thing) {
  return 'Please pay for ' + thing.name;
}

function roundFee(cents) {
  return Math.round(cents / 100) * 100;
}

function reminderFee(interestCents) {
  return roundFee(REMINDER_FEE_CENTS + interestCents);
}

function reminderText(thing) {
  return `${thing.name} is due on ${toDayString(thing.dueAt)}`;
}

module.exports = { REMINDER_CHANNEL, reminderFee, reminderText };
