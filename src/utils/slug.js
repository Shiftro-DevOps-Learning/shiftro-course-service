function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')     // strip special chars
    .replace(/[\s_-]+/g, '-')     // collapse whitespace & underscores to -
    .replace(/^-+|-+$/g, '');     // trim leading/trailing -
}

module.exports = { slugify };
