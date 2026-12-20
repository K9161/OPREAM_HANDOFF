'use strict';
require('./utils/dnsOverride');
const mongoose = require('mongoose');
const config = require('./config');
const logger = require('./utils/logger');
const { createApp } = require('./app');
const jobs = require('./jobs');
const { seedAdminIfNeeded } = require('./services/bootstrap');
const { seedRoleAccountsIfNeeded } = require('./services/bootstrapAccounts');
const { attachWebSocket } = require('./services/wsServer');

// Printed once on startup so the team sees the server is up.
function printWelcome(port) {
  const lines = [
    '',
    '  ======================================================',
    '   مرحباً بكم في Opream Backend - السيرفر شغال',
    '   Welcome to the Opream Backend - the server is running',
    '  ======================================================',
    `    Environment : ${config.env}`,
    `    Port        : ${port}`,
    `    REST API    : http://localhost:${port}/api`,
    `    Health      : http://localhost:${port}/health`,
    `    WebSocket   : ws://localhost:${port}/api/ws`,
    '',
  ];
  // eslint-disable-next-line no-console
  console.log(lines.join('\n'));
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Connects with retries and logs the real reason each time (bad password, Atlas IP allow-list, DNS ...).
async function connectDatabase() {
  const attempts = Number(process.env.DB_CONNECT_ATTEMPTS) || 10;
  for (let i = 1; i <= attempts; i += 1) {
    try {
      await mongoose.connect(config.mongoUri, {
        autoIndex: process.env.MONGO_AUTO_INDEX !== 'false',
        serverSelectionTimeoutMS: 15_000,
      });
      logger.info('database connected');
      return;
    } catch (err) {
      logger.error('database connection failed', { attempt: i, of: attempts, message: err.message });
      if (i === attempts) throw err;
      await sleep(5_000);
    }
  }
}

async function main() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is not set');

  // Listen first: the service answers /health and CORS preflights even while the database is still connecting,
  // so the browser sees a clear JSON error instead of an opaque CORS/502 failure.
  const app = createApp();
  const server = app.listen(config.port, () => {
    logger.info(`listening on ${config.port}`);
    printWelcome(config.port);
  });
  attachWebSocket(server);

  await connectDatabase();
  try {
    await seedAdminIfNeeded();
  } catch (err) {
    logger.error('admin seeding failed', { message: err.message });
  }
  try {
    await seedRoleAccountsIfNeeded();
  } catch (err) {
    // A bad optional account variable must not stop the whole API from starting.
    logger.error('role accounts seeding failed', { message: err.message });
  }
  jobs.start();

  const shutdown = async (signal) => {
    logger.info(`${signal} received, shutting down`);
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  logger.error('startup failed', { message: err.message });
  process.exit(1);
});
