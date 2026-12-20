'use strict';

const config = require('../config');
const logger = require('../utils/logger');

let transport = null;
let warned = false;

const SEND_TIMEOUT_MS = Number(process.env.MAIL_TIMEOUT_MS || 12000);

// Rejects if the promise does not settle in `ms`, so a stuck mail server can never hang a request.
function withTimeout(promise, ms, label) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

// Option 1 (recommended on Railway, which often blocks outbound SMTP ports):
//   set RESEND_API_KEY (+ MAIL_FROM) and mail is sent over HTTPS through Resend.
// Option 2: nodemailer + SMTP_URL (now with short timeouts).
// Otherwise:
//  - production: throws (email is required for activation and password reset)
//  - development: logs the message so the flow can be tested locally
function getTransport() {
  if (transport !== null) return transport;
  if (config.mail.smtpUrl) {
    try {
      // eslint-disable-next-line global-require, import/no-unresolved
      const nodemailer = require('nodemailer');
      transport = nodemailer.createTransport(config.mail.smtpUrl, {
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
        dnsTimeout: 5000,
      });
      return transport;
    } catch (err) {
      logger.error('mailer_unavailable', { reason: 'nodemailer not installed' });
    }
  }
  transport = false;
  return transport;
}

async function sendViaResend({ to, subject, text }) {
  const response = await withTimeout(fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from: config.mail.from, to: [to], subject, text }),
  }), SEND_TIMEOUT_MS, 'Resend request');
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`Resend failed (${response.status}): ${detail.slice(0, 300)}`);
  }
  return { delivered: true };
}

async function sendMail({ to, subject, text }) {
  if (process.env.RESEND_API_KEY) return sendViaResend({ to, subject, text });

  const t = getTransport();
  if (t) {
    await withTimeout(t.sendMail({ from: config.mail.from, to, subject, text }), SEND_TIMEOUT_MS, 'SMTP send');
    return { delivered: true };
  }
  if (config.isProd) {
    throw new Error('No mail transport configured (SMTP_URL / nodemailer)');
  }
  if (!warned) {
    warned = true;
    logger.warn('mailer_dev_outbox', { note: 'Emails are logged, not sent. Set SMTP_URL to send.' });
  }
  logger.info('mail_outbox', { to, subject, text });
  return { delivered: false };
}

module.exports = { sendMail };
