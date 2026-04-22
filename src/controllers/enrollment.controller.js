const enrollmentModel = require('../models/enrollment.model');
const cohortModel = require('../models/cohort.model');
const { getUser } = require('../grpc/authClient');

// Student: reserve a seat in a cohort (status = interested)
async function enroll(req, res) {
  const { cohortId } = req.body;
  const userId = req.user.userId;

  if (!cohortId) return res.status(400).json({ error: 'cohortId is required' });

  try {
    const cohort = await cohortModel.getById(cohortId);
    if (!cohort) return res.status(404).json({ error: 'Cohort not found' });
    if (cohort.status !== 'upcoming') {
      return res.status(400).json({ error: 'Cohort is no longer accepting enrollments' });
    }

    const existing = await enrollmentModel.findByUserAndCohort(userId, cohortId);
    if (existing && existing.status !== 'withdrawn') {
      return res.status(409).json({ error: 'Already enrolled in this cohort' });
    }

    const activeCount = await cohortModel.countEnrollments(cohortId);
    if (activeCount >= cohort.capacity) {
      return res.status(409).json({ error: 'Cohort is full' });
    }

    const enrollment = await enrollmentModel.createEnrollment(userId, cohortId);
    res.status(201).json({ enrollment });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Already enrolled' });
    }
    console.error('enroll error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// Student: list own enrollments (with course + cohort details)
async function listMyEnrollments(req, res) {
  try {
    const items = await enrollmentModel.listForUser(req.user.userId);
    res.json({ enrollments: items });
  } catch (err) {
    console.error('listMyEnrollments error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// Student: withdraw from a cohort
async function withdraw(req, res) {
  const { cohortId } = req.params;
  try {
    const result = await enrollmentModel.withdraw(req.user.userId, cohortId);
    if (!result) return res.status(404).json({ error: 'No active enrollment found' });
    res.json({ enrollment: result });
  } catch (err) {
    console.error('withdraw error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// Admin: list enrollments for a cohort, with user details fetched via gRPC
async function listForCohort(req, res) {
  try {
    const enrollments = await enrollmentModel.listForCohort(req.params.cohortId);

    // Enrich each enrollment with user info from auth-service (via gRPC)
    const enriched = await Promise.all(
      enrollments.map(async (e) => {
        try {
          const user = await getUser(e.user_id);
          return { ...e, user };
        } catch {
          return { ...e, user: null };
        }
      })
    );

    res.json({ enrollments: enriched });
  } catch (err) {
    console.error('listForCohort error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// Admin: confirm an enrollment (status: interested -> confirmed)
async function confirmEnrollment(req, res) {
  try {
    const result = await enrollmentModel.updateStatus(req.params.id, 'confirmed');
    if (!result) return res.status(404).json({ error: 'Enrollment not found' });
    res.json({ enrollment: result });
  } catch (err) {
    console.error('confirmEnrollment error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = {
  enroll,
  listMyEnrollments,
  withdraw,
  listForCohort,
  confirmEnrollment,
};
