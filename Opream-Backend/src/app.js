'use strict';

const express = require('express');
const cors = require('cors');
const config = require('./config');
const { requestId, securityHeaders } = require('./middlewares/security');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');
const routes = require('./routes');
const { rateLimit } = require('./middlewares/rateLimit');
const { browserCompat, helpers } = require('./compat/browserCompat');

// Factory so tests can build the app without listening on a port.
function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy ? 1 : false);
  app.use(requestId);
  app.use(securityHeaders);
  // Allowed browser origins: normalised so quotes, spaces and trailing slashes in CORS_ORIGINS never break matching.
  const allowedOrigins = new Set(
    config.corsOrigins
      .map((o) => String(o || '').trim().replace(/^["']|["']$/g, '').replace(/\/+$/, ''))
      .filter(Boolean)
  );
  const corsOptions = {
    origin(origin, cb) {
      // No Origin header = same-origin / curl / mobile clients: nothing to check.
      if (!origin || allowedOrigins.has(origin.replace(/\/+$/, ''))) return cb(null, true);
      return cb(null, false);
    },
    credentials: true,
    optionsSuccessStatus: 204,
    maxAge: 600,
  };
  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions)); // answer every preflight directly with the CORS headers
  // Material uploads arrive base64-encoded, so their route gets a larger body limit.
  app.use((req, res, next) => (req.path.startsWith('/api/materials') ? express.json({ limit: '40mb' })(req, res, next) : express.json({ limit: '1mb' })(req, res, next)));
  app.get('/health', (req, res) => res.json({ ok: true, db: require('mongoose').connection.readyState === 1 ? 'connected' : 'connecting' }));
  app.get('/', (req, res) => res.json({
    message: 'مرحباً بكم في Opream API — السيرفر شغال 🎉 / Welcome to the Opream API, the server is running.',
    service: 'opream-backend',
    environment: config.env,
    endpoints: { api: '/api', health: '/health', realtime: '/api/realtime/stream', websocket: '/api/ws' },
  }));
  app.use('/api', rateLimit({ windowMs: 60_000, max: config.rateLimit.apiMax, name: 'api' }));
  app.use('/api', browserCompat);
  app.use('/api', helpers);
  app.use('/api', routes);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
