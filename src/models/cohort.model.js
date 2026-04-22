const { query } = require('../config/db');

async function listCohortsForCourse(courseId) {
  const result = await query(
    `SELECT id, course_id, name, start_date, end_date, capacity, status, created_at
     FROM cohorts
     WHERE course_id = $1
     ORDER BY start_date ASC`,
    [courseId]
  );
  return result.rows;
}

async function getById(id) {
  const result = await query(
    `SELECT id, course_id, name, start_date, end_date, capacity, status, created_at
     FROM cohorts WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

async function createCohort(data) {
  const { courseId, name, startDate, endDate, capacity, status } = data;
  const result = await query(
    `INSERT INTO cohorts (course_id, name, start_date, end_date, capacity, status)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [courseId, name, startDate, endDate, capacity || 30, status || 'upcoming']
  );
  return result.rows[0];
}

async function updateCohort(id, data) {
  const fields = [];
  const values = [];
  let idx = 1;

  const map = {
    name: 'name',
    startDate: 'start_date',
    endDate: 'end_date',
    capacity: 'capacity',
    status: 'status',
  };

  for (const [key, column] of Object.entries(map)) {
    if (data[key] !== undefined) {
      fields.push(`${column} = $${idx++}`);
      values.push(data[key]);
    }
  }

  if (fields.length === 0) return getById(id);

  values.push(id);
  const result = await query(
    `UPDATE cohorts SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
    values
  );
  return result.rows[0] || null;
}

async function deleteCohort(id) {
  const result = await query(`DELETE FROM cohorts WHERE id = $1 RETURNING id`, [id]);
  return result.rowCount > 0;
}

async function countEnrollments(cohortId) {
  const result = await query(
    `SELECT COUNT(*)::int AS count FROM enrollments WHERE cohort_id = $1 AND status != 'withdrawn'`,
    [cohortId]
  );
  return result.rows[0].count;
}

module.exports = {
  listCohortsForCourse,
  getById,
  createCohort,
  updateCohort,
  deleteCohort,
  countEnrollments,
};
