const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const courseRoutes = require('./routes/course.routes');
const cohortRoutes = require('./routes/cohort.routes');
const enrollmentRoutes = require('./routes/enrollment.routes');

function createApp() {
  const app = express();

  app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
  app.use(express.json());
  app.use(morgan('dev'));

  app.get('/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'shiftro-course-service',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/courses', courseRoutes);
  app.use('/api/cohorts', cohortRoutes);
  app.use('/api/enrollments', enrollmentRoutes);

  app.use((req, res) => {
    res.status(404).json({ error: 'Not found', path: req.path });
  });

  app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

module.exports = { createApp };
