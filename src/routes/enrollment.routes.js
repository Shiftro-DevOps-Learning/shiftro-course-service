const express = require('express');
const enrollmentController = require('../controllers/enrollment.controller');
const { requireAuth, requireRole } = require('../middleware/auth.middleware');

const router = express.Router();

// Student endpoints
router.post('/', requireAuth, enrollmentController.enroll);
router.get('/me', requireAuth, enrollmentController.listMyEnrollments);
router.delete('/cohort/:cohortId', requireAuth, enrollmentController.withdraw);

// Admin endpoints
router.get(
  '/cohort/:cohortId',
  requireAuth,
  requireRole('admin'),
  enrollmentController.listForCohort
);

router.patch(
  '/:id/confirm',
  requireAuth,
  requireRole('admin'),
  enrollmentController.confirmEnrollment
);

module.exports = router;
