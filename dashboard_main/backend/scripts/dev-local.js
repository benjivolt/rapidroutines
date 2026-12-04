// Zero-config local server: starts an in-memory MongoDB and a throwaway JWT secret,
// then boots the normal server. Data is lost when the process exits.
//   npm run dev:local        (from dashboard_main/backend)
// Use `npm run dev` with a real .env when you need data to persist.
require('dotenv').config();
const crypto = require('crypto');
const { MongoMemoryServer } = require('mongodb-memory-server');

(async () => {
  if (!process.env.MONGO_URI) {
    const mongod = await MongoMemoryServer.create();
    process.env.MONGO_URI = mongod.getUri('rapidroutines');
    const stop = () => mongod.stop().finally(() => process.exit(0));
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
    console.log('Using an in-memory MongoDB (data resets on restart).');
  }
  if (!process.env.JWT_SECRET) process.env.JWT_SECRET = crypto.randomBytes(36).toString('base64url');
  require('../server');
})().catch((err) => {
  console.error('Could not start the local server:', err.message);
  process.exit(1);
});
