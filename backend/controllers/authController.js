const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const User = require('../models/User');
const College = require('../models/College');
const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const asyncH = require('../utils/async');
const log = require('../utils/log');
const mail = require('../utils/mailer');
const httpError = require('../utils/httpError');


const sign = (u) => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });
const DUMMY = bcrypt.hashSync('dummy-password-for-timing', 10);


async function attempt(req, res, { collegeCode, email, password, role }) {
  let college = null;
  if (role !== 'platform') {
    college = await College.findOne({ code: String(collegeCode || '').toUpperCase().trim() });
  }
  const q = { email: String(email || '').toLowerCase().trim(), college: college ? college._id : null };
  if (role) q.role = role;
  const u = role !== 'platform' && !college ? null : await User.findOne(q).select('+password');
  const ok = await bcrypt.compare(String(password || ''), u ? u.password : DUMMY);
  if (!u || !ok || !u.isActive) return res.status(401).json({ message: 'Invalid credentials' });
  if (college && !college.isActive) return res.status(403).json({ message: 'This college account is deactivated' });
  await User.updateOne({ _id: u._id }, { lastLogin: new Date() });
  req.user = u; log(req, 'login', 'auth');
  res.json({ token: sign(u), user: u.toJSON(), college: college && { name: college.name, code: college.code } });
}
exports.platformLogin = asyncH((req, res) => attempt(req, res, { ...req.body, role: 'platform' }));
exports.collegeLogin = asyncH((req, res) => {
  const role = ['college', 'faculty', 'student'].includes(req.body.role) ? req.body.role : undefined;
  return attempt(req, res, { collegeCode: req.body.collegeCode, email: req.body.email, password: req.body.password, role });
});
exports.memberLogin = asyncH((req, res) => {
  if (!['student', 'faculty'].includes(req.body.role)) throw httpError(400, 'Invalid role');
  return attempt(req, res, req.body);
});


exports.me = asyncH(async (req, res) => {
  let profile = null;
  if (req.user.role === 'student') profile = await Student.findOne({ user: req.user._id }).populate('department course', 'name');
  if (req.user.role === 'faculty') profile = await Faculty.findOne({ user: req.user._id }).populate('department', 'name');
  const college = req.user.college ? await College.findById(req.user.college).select('name code') : null;
  res.json({ user: req.user, profile, college });
});


exports.updateProfile = asyncH(async (req, res) => {
  const u = req.user;
  if (req.body.phone !== undefined) u.phone = String(req.body.phone).slice(0, 20);
  if (req.body.name && u.role !== 'student') u.name = String(req.body.name).trim().slice(0, 120);
  await u.save();
  res.json({ user: u });
});


exports.changePassword = asyncH(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (typeof newPassword !== 'string' || newPassword.length < 8) throw httpError(400, 'New password must be at least 8 characters');
  const u = await User.findById(req.user._id).select('+password');
  if (!(await bcrypt.compare(String(currentPassword || ''), u.password))) throw httpError(400, 'Current password is incorrect');
  u.password = newPassword; await u.save();
  log(req, 'change_password', 'auth');
  res.json({ message: 'Password updated' });
});


exports.forgotPassword = asyncH(async (req, res) => {
  const { email, collegeCode } = req.body;
  const college = collegeCode ? await College.findOne({ code: String(collegeCode).toUpperCase().trim() }) : null;
  const u = await User.findOne({ email: String(email || '').toLowerCase().trim(), college: college ? college._id : null });
  if (u && u.isActive) {
    const token = crypto.randomBytes(32).toString('hex');
    u.resetTokenHash = crypto.createHash('sha256').update(token).digest('hex');
    u.resetExpires = new Date(Date.now() + 30 * 60 * 1000);
    await u.save({ validateBeforeSave: false });
    const link = `${(process.env.CLIENT_URL || '').split(',')[0]}/reset-password/${token}`;
    mail(u.email, 'CampusOne password reset', `Use this link within 30 minutes to reset your password:\n${link}`).catch(() => {});
  }
  res.json({ message: 'If the account exists, a reset link has been sent.' });
});


exports.resetPassword = asyncH(async (req, res) => {
  const { password } = req.body;
  if (typeof password !== 'string' || password.length < 8) throw httpError(400, 'Password must be at least 8 characters');
  const hash = crypto.createHash('sha256').update(String(req.params.token)).digest('hex');
  const u = await User.findOne({ resetTokenHash: hash, resetExpires: { $gt: new Date() } }).select('+resetTokenHash +resetExpires');
  if (!u) throw httpError(400, 'Reset link is invalid or expired');
  u.password = password; u.resetTokenHash = undefined; u.resetExpires = undefined;
  await u.save();
  res.json({ message: 'Password reset successful' });
});