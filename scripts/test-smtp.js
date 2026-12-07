/**
 * Hostinger / SMTP credential + connectivity test.
 *
 * Run from the Backend folder (locally or on the Hostinger server over SSH):
 *   node scripts/test-smtp.js
 *   node scripts/test-smtp.js 587 false      # override port + secure
 *
 * It prints the SMTP config (never the password), verifies login and sends
 * one test email to ADMIN_NOTIFICATION_EMAIL / ADMIN_EMAIL.
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env.production') });
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
require('dotenv').config();

const nodemailer = require('nodemailer');

const clean = (value) => (value || '').trim().replace(/^["']|["']$/g, '').trim();

async function main() {
  const host = clean(process.env.SMTP_HOST) || 'smtp.hostinger.com';
  const user = clean(process.env.SMTP_USER);
  const rawPass = clean(process.env.SMTP_PASS);
  const pass = rawPass.replace(/\s+/g, '');
  const port = parseInt(process.argv[2] || clean(process.env.SMTP_PORT) || '465', 10);
  const secure = process.argv[3] ? process.argv[3] === 'true' : port === 465;
  const from = clean(process.env.SMTP_FROM) || user;
  const to = clean(process.env.ADMIN_NOTIFICATION_EMAIL || process.env.ADMIN_EMAIL || user);

  console.log('--- SMTP configuration ---');
  console.log({
    host,
    port,
    secure,
    user,
    passLength: pass.length,
    smtpPassHasSurroundingQuotes: /^["']|["']$/.test((process.env.SMTP_PASS || '').trim()),
    from,
    to
  });

  if (!host || !user || !pass) {
    console.error('SMTP_HOST / SMTP_USER / SMTP_PASS is missing in the environment.');
    process.exit(1);
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
    tls: { rejectUnauthorized: false }
  });

  try {
    await transporter.verify();
    console.log('[OK] SMTP login verified successfully.');
  } catch (err) {
    console.error('[FAIL] SMTP login (verify) failed.');
    console.error('  code        :', err.code);
    console.error('  responseCode:', err.responseCode);
    console.error('  response    :', err.response);
    console.error('  message     :', err.message);
    process.exit(2);
  }

  try {
    const info = await transporter.sendMail({
      from: `"DataGalactic SMTP Test" <${from}>`,
      to,
      subject: 'DataGalactic SMTP test - configuration working',
      text: 'If you received this email, Hostinger SMTP is configured correctly.'
    });
    console.log('[OK] Test email sent. messageId:', info.messageId, '->', to);
  } catch (err) {
    console.error('[FAIL] Test email could not be sent.');
    console.error('  code        :', err.code);
    console.error('  responseCode:', err.responseCode);
    console.error('  response    :', err.response);
    console.error('  message     :', err.message);
    process.exit(3);
  }
}

main();
