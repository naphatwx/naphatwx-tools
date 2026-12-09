const db = require('./db');
const log = require('./log');

async function createThing(req, res) {
  const name = (req.body.name || '').trim();
  if (!name) {
    return res.status(400).json({ code: 'INVALID_ARGUMENT', message: 'Name is required.' });
  }
  const owner = await db.owners.find(req.params.ownerId);
  if (owner.archived) {
    return res.status(409).json({ code: 'OWNER_ARCHIVED', message: 'This owner is archived. Ask an admin to restore it.' });
  }
  const thing = await db.things.insert({ ownerId: owner.id, name, status: 'PENDING' });
  return res.status(201).json(thing);
}

module.exports = { createThing };
