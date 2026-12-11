const crypto = require('crypto');
const College = require('../models/College');
const User = require('../models/User');
const asyncH = require('../utils/async');
const httpError = require('../utils/httpError');
const log = require('../utils/log');
const mail = require('../utils/mailer');
const { pick } = require('./resourceController');
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.list = asyncH(async (req, res) => {
  const f = req.query.q ? { $or: ['name', 'code'].map((k) => ({ [k]: new RegExp(esc(String(req.query.q).slice(0, 60)), 'i') })) } : {};
  const colleges = await College.find(f).populate('admin', 'name email').sort('-createdAt').limit(500).lean();
  const counts = await User.aggregate([{ $match: { role: { $in: ['student', 'faculty'] } } }, { $group: { _id: { c: '$college', r: '$role' }, n: { $sum: 1 } } }]);
  const data = colleges.map((c) => ({ ...c,
    students: (counts.find((x) => String(x._id.c) === String(c._id) && x._id.r === 'student') || {}).n || 0,
    faculty: (counts.find((x) => String(x._id.c) === String(c._id) && x._id.r === 'faculty') || {}).n || 0 }));
  res.json({ data, total: data.length, page: 1, pages: 1 });
});

exports.create = asyncH(async (req, res) => {
  const { adminName, adminEmail } = req.body;
  if (!adminName || !adminEmail) throw httpError(400, 'Administrator name and email are required');
  const generated = !req.body.adminPassword;
  const password = req.body.adminPassword || crypto.randomBytes(6).toString('base64url') + 'a1';
  const college = await College.create({ ...pick(req.body, ['name', 'code', 'email', 'phone', 'address']), createdBy: req.user._id });
  try {
    const admin = await User.create({ name: adminName, email: adminEmail, password, role: 'college', college: college._id, createdBy: req.user._id });
    college.admin = admin._id; await college.save();
    log(req, 'create', 'college', { id: college._id });
    await mail(admin.email, 'Your CampusOne college account', `College code: ${college.code}\nEmail: ${admin.email}\nTemporary password: ${password}\nPlease change it after login.`);
    res.status(201).json({ college, ...(generated ? { tempPassword: password, message: 'Share this temporary password securely. It is shown only once.' } : {}) });
  } catch (e) { await College.deleteOne({ _id: college._id }); throw e; }
});

exports.update = asyncH(async (req, res) => {
  const c = await College.findById(req.params.id); if (!c) throw httpError(404, 'Not found');
  c.set(pick(req.body, ['name', 'email', 'phone', 'address', 'isActive'])); await c.save();
  log(req, c.isActive ? 'activate' : 'deactivate', 'college', { id: c._id });
  res.json({ college: c });
});
