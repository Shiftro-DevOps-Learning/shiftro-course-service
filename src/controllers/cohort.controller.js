const { validationResult } = require('express-validator');
const cohortModel = require('../models/cohort.model');
const courseModel = require('../models/course.model');

async function create(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const course = await courseModel.getById(req.body.courseId);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    const cohort = await cohortModel.createCohort(req.body);
    res.status(201).json({ cohort });
  } catch (err) {
    console.error('create cohort error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

async function update(req, res) {
  try {
    const cohort = await cohortModel.updateCohort(req.params.id, req.body);
    if (!cohort) return res.status(404).json({ error: 'Cohort not found' });
    res.json({ cohort });
  } catch (err) {
    console.error('update cohort error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

async function remove(req, res) {
  try {
    const ok = await cohortModel.deleteCohort(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Cohort not found' });
    res.status(204).end();
  } catch (err) {
    console.error('delete cohort error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = { create, update, remove };
