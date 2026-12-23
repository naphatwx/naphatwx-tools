function toSlug(name) {
  const lower = name.toLowerCase();
  const dashed = lower.replace(/[^a-z0-9]+/g, '-');
  return dashed.replace(/^-|-$/g, '');
}

module.exports = { toSlug };
