const { query } = require('../config/db');

async function findByUserAndCohort(userId, cohortId) {
  const result = await query(
    `SELECT id, user_id, cohort_id, status, enrolled_at
     FROM enrollments WHERE user_id = $1 AND cohort_id = $2`,
    [userId, cohortId]
  );
  return result.rows[0] || null;
}

async function createEnrollment(userId, cohortId) {
  const result = await query(
    `INSERT INTO enrollments (user_id, cohort_id, status)
     VALUES ($1, $2, 'interested')
     RETURNING id, user_id, cohort_id, status, enrolled_at`,
    [userId, cohortId]
  );
  return result.rows[0];
}

async function listForUser(userId) {
  const result = await query(
    `SELECT e.id, e.status, e.enrolled_at,
            co.id AS cohort_id, co.name AS cohort_name,
            co.start_date, co.end_date, co.status AS cohort_status,
            c.id AS course_id, c.title AS course_title, c.slug AS course_slug
     FROM enrollments e
     JOIN cohorts co ON co.id = e.cohort_id
     JOIN courses c ON c.id = co.course_id
     WHERE e.user_id = $1
     ORDER BY e.enrolled_at DESC`,
    [userId]
  );
  return result.rows;
}

async function listForCohort(cohortId) {
  const result = await query(
    `SELECT id, user_id, cohort_id, status, enrolled_at
     FROM enrollments WHERE cohort_id = $1 ORDER BY enrolled_at DESC`,
    [cohortId]
  );
  return result.rows;
}

async function updateStatus(enrollmentId, status) {
  const result = await query(
    `UPDATE enrollments SET status = $1 WHERE id = $2
     RETURNING id, user_id, cohort_id, status, enrolled_at`,
    [status, enrollmentId]
  );
  return result.rows[0] || null;
}

async function withdraw(userId, cohortId) {
  const result = await query(
    `UPDATE enrollments SET status = 'withdrawn'
     WHERE user_id = $1 AND cohort_id = $2
     RETURNING id, user_id, cohort_id, status`,
    [userId, cohortId]
  );
  return result.rows[0] || null;
}

module.exports = {
  findByUserAndCohort,
  createEnrollment,
  listForUser,
  listForCohort,
  updateStatus,
  withdraw,
};
