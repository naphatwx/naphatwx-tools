export function thingLabel(thing) {
  return thing.archived ? `${thing.name} (archived by ${thing.archivedBy})` : thing.name
}
