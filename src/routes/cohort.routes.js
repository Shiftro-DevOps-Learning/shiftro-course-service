const express = require('express');
const { body } = require('express-validator');
const cohortController = require('../controllers/cohort.controller');
const { requireAuth, requireRole } = require('../middleware/auth.middleware');

const router = express.Router();

router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  [
    body('courseId').isUUID().withMessage('Valid courseId required'),
    body('name').trim().isLength({ min: 1 }).withMessage('Cohort name required'),
    body('startDate').isISO8601().withMessage('startDate must be a valid date (YYYY-MM-DD)'),
    body('endDate').isISO8601().withMessage('endDate must be a valid date (YYYY-MM-DD)'),
    body('capacity').optional().isInt({ min: 1, max: 1000 }),
    body('status').optional().isIn(['upcoming', 'in_progress', 'completed', 'cancelled']),
  ],
  cohortController.create
);

router.patch('/:id', requireAuth, requireRole('admin'), cohortController.update);
router.delete('/:id', requireAuth, requireRole('admin'), cohortController.remove);

module.exports = router;
