const { query } = require('../config/db');
const { slugify } = require('../utils/slug');

async function listPublishedCourses() {
  const result = await query(
    `SELECT id, title, slug, description, instructor, duration_weeks,
            price_inr, level, created_at
     FROM courses
     WHERE is_published = TRUE
     ORDER BY created_at DESC`
  );
  return result.rows;
}

async function listAllCourses() {
  const result = await query(
    `SELECT id, title, slug, description, syllabus, instructor, duration_weeks,
            price_inr, level, is_published, created_at, updated_at
     FROM courses
     ORDER BY created_at DESC`
  );
  return result.rows;
}

async function getBySlug(slug) {
  const result = await query(
    `SELECT id, title, slug, description, syllabus, instructor, duration_weeks,
            price_inr, level, is_published, created_at
     FROM courses WHERE slug = $1`,
    [slug]
  );
  return result.rows[0] || null;
}

async function getById(id) {
  const result = await query(
    `SELECT id, title, slug, description, syllabus, instructor, duration_weeks,
            price_inr, level, is_published, created_at
     FROM courses WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

async function createCourse(data) {
  const {
    title, description, syllabus, instructor,
    durationWeeks, priceInr, level, isPublished,
  } = data;
  const slug = slugify(title);
  const result = await query(
    `INSERT INTO courses
       (title, slug, description, syllabus, instructor,
        duration_weeks, price_inr, level, is_published)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      title, slug, description, syllabus || null, instructor || null,
      durationWeeks || 12, priceInr || 0, level || 'beginner', !!isPublished,
    ]
  );
  return result.rows[0];
}

async function updateCourse(id, data) {
  const fields = [];
  const values = [];
  let idx = 1;

  const map = {
    title: 'title',
    description: 'description',
    syllabus: 'syllabus',
    instructor: 'instructor',
    durationWeeks: 'duration_weeks',
    priceInr: 'price_inr',
    level: 'level',
    isPublished: 'is_published',
  };

  for (const [key, column] of Object.entries(map)) {
    if (data[key] !== undefined) {
      fields.push(`${column} = $${idx++}`);
      values.push(data[key]);
    }
  }

  if (data.title !== undefined) {
    fields.push(`slug = $${idx++}`);
    values.push(slugify(data.title));
  }

  if (fields.length === 0) return getById(id);

  values.push(id);
  const result = await query(
    `UPDATE courses SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
    values
  );
  return result.rows[0] || null;
}

async function deleteCourse(id) {
  const result = await query(`DELETE FROM courses WHERE id = $1 RETURNING id`, [id]);
  return result.rowCount > 0;
}

module.exports = {
  listPublishedCourses,
  listAllCourses,
  getBySlug,
  getById,
  createCourse,
  updateCourse,
  deleteCourse,
};
