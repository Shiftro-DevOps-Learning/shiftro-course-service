/**
 * gRPC client that connects to shiftro-auth-service.
 * Used by middleware to verify JWTs and fetch user details.
 */

const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const { authProtoPath } = require('shiftro-proto');

const packageDefinition = protoLoader.loadSync(authProtoPath, {
  keepCase: false,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});
const authProto = grpc.loadPackageDefinition(packageDefinition).shiftro.auth;

let client = null;

function getClient() {
  if (client) return client;

  const host = process.env.AUTH_GRPC_HOST || 'localhost';
  const port = process.env.AUTH_GRPC_PORT || '50051';
  const target = `${host}:${port}`;

  client = new authProto.AuthService(target, grpc.credentials.createInsecure());
  console.log(`gRPC client connected to auth-service at ${target}`);
  return client;
}

/**
 * Verify a JWT by calling auth-service over gRPC.
 * Returns the user info if valid, throws on invalid.
 */
function verifyToken(token) {
  return new Promise((resolve, reject) => {
    getClient().verifyToken({ token }, (err, response) => {
      if (err) return reject(err);
      if (!response.valid) {
        return reject(new Error(response.error || 'invalid token'));
      }
      resolve({
        userId: response.userId,
        email: response.email,
        role: response.role,
      });
    });
  });
}

/**
 * Fetch user details by ID via gRPC.
 */
function getUser(userId) {
  return new Promise((resolve, reject) => {
    getClient().getUser({ userId }, (err, response) => {
      if (err) return reject(err);
      if (!response.found) return resolve(null);
      resolve({
        userId: response.userId,
        email: response.email,
        fullName: response.fullName,
        role: response.role,
        createdAt: response.createdAt,
      });
    });
  });
}

module.exports = { verifyToken, getUser };
