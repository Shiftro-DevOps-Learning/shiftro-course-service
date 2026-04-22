/**
 * Authentication middleware for course-service.
 *
 * Instead of verifying JWTs locally, this service makes a gRPC call to
 * auth-service. This means only auth-service holds the JWT_SECRET, which
 * is the correct security boundary in a microservices architecture.
 */

const { verifyToken } = require('../grpc/authClient');

async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const parts = authHeader.split(' ');

  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({ error: 'Missing or malformed Authorization header' });
  }

  const token = parts[1];
  try {
    const user = await verifyToken(token);
    req.user = user; // { userId, email, role }
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token', detail: err.message });
  }
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
    if (req.user.role !== role) {
      return res.status(403).json({ error: `Requires role: ${role}` });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
