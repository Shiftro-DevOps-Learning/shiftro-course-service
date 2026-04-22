const { validationResult } = require('express-validator');
const courseModel = require('../models/course.model');
const cohortModel = require('../models/cohort.model');

// Public: list published courses
async function listPublic(req, res) {
  try {
    const courses = await courseModel.listPublishedCourses();
    res.json({ courses });
  } catch (err) {
    console.error('listPublic error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// Public: get one course by slug, with cohorts
async function getBySlug(req, res) {
  try {
    const course = await courseModel.getBySlug(req.params.slug);
    if (!course || !course.is_published) {
      return res.status(404).json({ error: 'Course not found' });
    }
    const cohorts = await cohortModel.listCohortsForCourse(course.id);
    res.json({ course, cohorts });
  } catch (err) {
    console.error('getBySlug error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// Admin: list all courses (including unpublished)
async function listAll(req, res) {
  try {
    const courses = await courseModel.listAllCourses();
    res.json({ courses });
  } catch (err) {
    console.error('listAll error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// Admin: create course
async function create(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const course = await courseModel.createCourse(req.body);
    res.status(201).json({ course });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A course with that title/slug already exists' });
    }
    console.error('create course error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// Admin: update course
async function update(req, res) {
  try {
    const course = await courseModel.updateCourse(req.params.id, req.body);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    res.json({ course });
  } catch (err) {
    console.error('update course error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// Admin: delete course
async function remove(req, res) {
  try {
    const ok = await courseModel.deleteCourse(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Course not found' });
    res.status(204).end();
  } catch (err) {
    console.error('delete course error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = { listPublic, getBySlug, listAll, create, update, remove };
