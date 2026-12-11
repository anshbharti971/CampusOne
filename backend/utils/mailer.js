const nodemailer = require('nodemailer');
let tx;
const get = () => {
  if (tx !== undefined) return tx;
  tx = process.env.SMTP_HOST ? nodemailer.createTransport({
    host: process.env.SMTP_HOST, port: +process.env.SMTP_PORT || 587,
    secure: (+process.env.SMTP_PORT || 587) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  }) : null;
  if (!tx) console.warn('SMTP not configured: emails (account and password reset) will not be sent');
  return tx;
};
module.exports = async (to, subject, text) => {
  const t = get();
  if (!t) { if (process.env.NODE_ENV !== 'production') console.log(`[mail disabled] to=${to} subject=${subject}`); return false; }
  try { await t.sendMail({ from: process.env.MAIL_FROM, to, subject, text }); return true; }
  catch (e) { console.error('Mail error', e.message); return false; }
};