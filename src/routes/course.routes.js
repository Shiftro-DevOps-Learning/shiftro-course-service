const express = require('express');
const { body } = require('express-validator');
const courseController = require('../controllers/course.controller');
const { requireAuth, requireRole } = require('../middleware/auth.middleware');

const router = express.Router();

// Public
router.get('/', courseController.listPublic);
router.get('/slug/:slug', courseController.getBySlug);

// Admin
router.get('/admin/all', requireAuth, requireRole('admin'), courseController.listAll);

router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  [
    body('title').trim().isLength({ min: 3 }).withMessage('Title required (min 3 chars)'),
    body('description').trim().isLength({ min: 10 }).withMessage('Description required (min 10 chars)'),
    body('level').optional().isIn(['beginner', 'intermediate', 'advanced']),
    body('durationWeeks').optional().isInt({ min: 1, max: 104 }),
    body('priceInr').optional().isInt({ min: 0 }),
  ],
  courseController.create
);

router.patch('/:id', requireAuth, requireRole('admin'), courseController.update);
router.delete('/:id', requireAuth, requireRole('admin'), courseController.remove);

module.exports = router;
