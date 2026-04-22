require('dotenv').config();

const { createApp } = require('./app');

const PORT = parseInt(process.env.PORT || '5002', 10);

const app = createApp();
const server = app.listen(PORT, () => {
  console.log(`Course service REST listening on http://localhost:${PORT}`);
  console.log(`Auth service gRPC target: ${process.env.AUTH_GRPC_HOST || 'localhost'}:${process.env.AUTH_GRPC_PORT || '50051'}`);
});

const shutdown = (signal) => {
  console.log(`\n${signal} received, shutting down...`);
  server.close(() => {
    console.log('Server closed.');
    process.exit(0);
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
