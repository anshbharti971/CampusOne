const crypto = require('crypto');
const User = require('../models/User');
const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const Department = require('../models/Department');
const Course = require('../models/Course');
const Subject = require('../models/Subject');
const Attendance = require('../models/Attendance');
const Mark = require('../models/Mark');
const Submission = require('../models/AssignmentSubmission');
const QuizAttempt = require('../models/QuizAttempt');
const Notification = require('../models/Notification');
const asyncH = require('../utils/async');
const httpError = require('../utils/httpError');
const log = require('../utils/log');
const mail = require('../utils/mailer');
const { pick } = require('./resourceController');
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');


const kinds = {
  student: { Profile: Student, fields: ['rollNo', 'department', 'course', 'semester', 'section', 'phone'], idField: 'rollNo', populate: ['department course'] },
  faculty: { Profile: Faculty, fields: ['employeeId', 'department', 'designation', 'phone'], idField: 'employeeId', populate: ['department'] },
};


module.exports = (kind) => {
  const K = kinds[kind];
  const populate = [{ path: 'user', select: 'name email isActive lastLogin' }, { path: 'department', select: 'name' }, ...(kind === 'student' ? [{ path: 'course', select: 'name' }] : [])];
  const check = async (req, b) => {
    const c = req.user.college;
    if (b.department && !(await Department.exists({ _id: b.department, college: c }))) throw httpError(400, 'Invalid department');
    if (b.course && !(await Course.exists({ _id: b.course, college: c }))) throw httpError(400, 'Invalid course');
  };


  const list = asyncH(async (req, res) => {
    const u = req.user; const and = [];
    if (u.role !== 'platform') and.push({ college: u.college });
    if (u.role === 'faculty') {
      const subs = await Subject.find({ college: u.college, faculty: u._id }).select('course semester');
      if (kind === 'faculty') and.push({ user: u._id });
      else and.push({ $or: subs.length ? subs.map((s) => ({ course: s.course, semester: s.semester })) : [{ _id: null }] });
    }
    ['department', 'course', 'semester', 'section'].forEach((k) => { if (req.query[k] && K.fields.includes(k)) and.push({ [k]: String(req.query[k]) }); });
    if (req.query.q) {
      const rx = new RegExp(esc(String(req.query.q).slice(0, 60)), 'i');
      const users = await User.find({ role: kind, $or: [{ name: rx }, { email: rx }], ...(u.role !== 'platform' ? { college: u.college } : {}) }).select('_id');
      and.push({ $or: [{ user: { $in: users.map((x) => x._id) } }, { [K.idField]: rx }] });
    }
    const page = Math.max(1, +req.query.page || 1), limit = Math.min(1000, Math.max(1, +req.query.limit || 10));
    const f = and.length ? { $and: and } : {};
    const [data, total] = await Promise.all([
      K.Profile.find(f).populate(populate).sort('-createdAt').skip((page - 1) * limit).limit(limit), K.Profile.countDocuments(f)]);
    res.json({ data, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  });


  const create = asyncH(async (req, res) => {
    const { name, email } = req.body;
    if (typeof name !== 'string' || typeof email !== 'string' || !name.trim() || !email.trim()) throw httpError(400, 'Name and email are required');
    const b = pick(req.body, K.fields); await check(req, b);
    const generated = !req.body.password;
    const password = req.body.password || crypto.randomBytes(6).toString('base64url') + 'a1';
    if (typeof password !== 'string' || password.length < 8) throw httpError(400, 'Password must be at least 8 characters');
    const user = await User.create({ name, email, password, role: kind, college: req.user.college, createdBy: req.user._id });
    let p;
    try {
      p = await K.Profile.create({ ...b, college: req.user.college, user: user._id, createdBy: req.user._id });
    } catch (e) { await User.deleteOne({ _id: user._id }); throw e; }
    log(req, 'create', kind, { id: p._id });
    mail(user.email, 'Your CampusOne account', `Hello ${name},\nYour ${kind} account was created.\nEmail: ${user.email}\nTemporary password: ${password}\nPlease change it after login.`).catch(() => {});
    res.status(201).json({ profile: await p.populate(populate), ...(generated ? { tempPassword: password, message: 'Share this temporary password securely. It is shown only once.' } : {}) });
  });


  const mine = async (req) => {
    const p = await K.Profile.findOne({ _id: req.params.id, college: req.user.college });
    if (!p) throw httpError(404, 'Not found'); return p;
  };
  const update = asyncH(async (req, res) => {
    const p = await mine(req); const b = pick(req.body, K.fields); await check(req, b);
    if (req.body.password && (typeof req.body.password !== 'string' || req.body.password.length < 8)) throw httpError(400, 'Password must be at least 8 characters');
    p.set(b); await p.save();
    const user = await User.findById(p.user);
    if (req.body.name) user.name = req.body.name;
    if (req.body.email) user.email = req.body.email;
    if (req.body.isActive !== undefined) user.isActive = !!req.body.isActive;
    if (req.body.password) user.password = req.body.password;
    await user.save(); log(req, 'update', kind, { id: p._id });
    res.json({ profile: await p.populate(populate) });
  });
  const remove = asyncH(async (req, res) => {
    const p = await mine(req);
    if (kind === 'student') await Promise.all([Attendance, Mark, Submission, QuizAttempt].map((M) => M.deleteMany({ student: p.user })));
    else await Subject.updateMany({ college: p.college, faculty: p.user }, { $set: { faculty: null } });
    await Notification.deleteMany({ user: p.user });
    await User.deleteOne({ _id: p.user }); await p.deleteOne();
    log(req, 'delete', kind, { id: p._id }); res.json({ message: 'Deleted' });
  });
  return { list, create, update, remove };
};