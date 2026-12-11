const mongoose = require('mongoose');
const College = require('../models/College');
const User = require('../models/User');
const Student = require('../models/Student');
const Subject = require('../models/Subject');
const Department = require('../models/Department');
const Attendance = require('../models/Attendance');
const Mark = require('../models/Mark');
const Assignment = require('../models/Assignment');
const Quiz = require('../models/Quiz');
const Note = require('../models/Note');
const Submission = require('../models/AssignmentSubmission');
const ActivityLog = require('../models/ActivityLog');
const asyncH = require('../utils/async');
const { subjectIds } = require('./resourceController');

const pct = (a, t) => (t ? +((a / t) * 100).toFixed(1) : 0);
const attSummary = (rows) => { const t = rows.reduce((s, r) => s + r.n, 0); const p = rows.filter((r) => r._id !== 'absent').reduce((s, r) => s + r.n, 0); return pct(p, t); };

exports.dashboard = asyncH(async (req, res) => {
  const u = req.user; const out = { cards: [], charts: [], recent: [] };
  if (u.role === 'platform') {
    const [colleges, active, students, faculty, wise, names] = await Promise.all([
      College.countDocuments(), College.countDocuments({ isActive: true }), User.countDocuments({ role: 'student' }), User.countDocuments({ role: 'faculty' }),
      User.aggregate([{ $match: { role: 'student', college: { $ne: null } } }, { $group: { _id: '$college', n: { $sum: 1 } } }]), College.find().select('name code').lean()]);
    out.cards = [{ label: 'Colleges', value: colleges }, { label: 'Active colleges', value: active }, { label: 'Students', value: students }, { label: 'Faculty', value: faculty }];
    out.charts = [{ title: 'College-wise student strength', type: 'bar', data: names.map((c) => ({ name: c.code, value: (wise.find((w) => String(w._id) === String(c._id)) || {}).n || 0 })) }];
    out.recent = await ActivityLog.find().sort('-createdAt').limit(8).populate('user', 'name').lean();
  } else if (u.role === 'college') {
    const c = u.college;
    const [students, faculty, depts, subjects, deptWise, att] = await Promise.all([
      User.countDocuments({ college: c, role: 'student' }), User.countDocuments({ college: c, role: 'faculty' }), Department.countDocuments({ college: c }), Subject.countDocuments({ college: c }),
      Student.aggregate([{ $match: { college: c } }, { $group: { _id: '$department', n: { $sum: 1 } } }, { $lookup: { from: 'departments', localField: '_id', foreignField: '_id', as: 'd' } }]),
      Attendance.aggregate([{ $match: { college: c } }, { $group: { _id: '$status', n: { $sum: 1 } } }])]);
    out.cards = [{ label: 'Students', value: students }, { label: 'Faculty', value: faculty }, { label: 'Departments', value: depts }, { label: 'Subjects', value: subjects }, { label: 'Avg attendance %', value: attSummary(att) }];
    out.charts = [{ title: 'Department-wise students', type: 'bar', data: deptWise.map((d) => ({ name: (d.d[0] || {}).name || 'Unassigned', value: d.n })) },
      { title: 'Attendance split', type: 'pie', data: att.map((a) => ({ name: a._id, value: a.n })) }];
    out.recent = await ActivityLog.find({ college: c }).sort('-createdAt').limit(8).populate('user', 'name').lean();
  } else if (u.role === 'faculty') {
    const ids = await subjectIds(req);
    const [assignments, quizzes, notes, perf, att] = await Promise.all([
      Assignment.countDocuments({ createdBy: u._id }), Quiz.countDocuments({ createdBy: u._id }), Note.countDocuments({ createdBy: u._id }),
      Mark.aggregate([{ $match: { subject: { $in: ids } } }, { $group: { _id: '$subject', avg: { $avg: '$percentage' } } }, { $lookup: { from: 'subjects', localField: '_id', foreignField: '_id', as: 's' } }]),
      Attendance.aggregate([{ $match: { subject: { $in: ids } } }, { $group: { _id: '$status', n: { $sum: 1 } } }])]);
    out.cards = [{ label: 'My subjects', value: ids.length }, { label: 'Assignments', value: assignments }, { label: 'Quizzes', value: quizzes }, { label: 'Notes', value: notes }, { label: 'Class attendance %', value: attSummary(att) }];
    out.charts = [{ title: 'Subject-wise average marks %', type: 'bar', data: perf.map((p) => ({ name: (p.s[0] || {}).name || '?', value: +p.avg.toFixed(1) })) }];
  } else {
    const ids = await subjectIds(req);
    const [att, marks, subs] = await Promise.all([
      Attendance.aggregate([{ $match: { student: u._id } }, { $group: { _id: { s: '$subject', st: '$status' }, n: { $sum: 1 } } }]),
      Mark.find({ student: u._id }).populate('examination', 'title').sort('-createdAt').limit(10).lean(),
      Submission.find({ student: u._id }).distinct('assignment')]);
    const pending = await Assignment.countDocuments({ subject: { $in: ids }, deadline: { $gt: new Date() }, _id: { $nin: subs } });
    const total = att.reduce((s, a) => s + a.n, 0), present = att.filter((a) => a._id.st !== 'absent').reduce((s, a) => s + a.n, 0);
    const names = await Subject.find({ _id: { $in: ids } }).select('name').lean();
    const per = names.map((s) => { const rows = att.filter((a) => String(a._id.s) === String(s._id)); return { name: s.name, value: pct(rows.filter((r) => r._id.st !== 'absent').reduce((x, r) => x + r.n, 0), rows.reduce((x, r) => x + r.n, 0)) }; });
    const avg = marks.length ? +(marks.reduce((s, m) => s + (m.percentage || 0), 0) / marks.length).toFixed(1) : 0;
    out.cards = [{ label: 'Subjects', value: ids.length }, { label: 'Attendance %', value: pct(present, total) }, { label: 'Average marks %', value: avg }, { label: 'Pending assignments', value: pending }];
    out.charts = [{ title: 'Subject-wise attendance %', type: 'bar', data: per }, { title: 'Recent exam performance %', type: 'bar', data: marks.reverse().map((m) => ({ name: (m.examination || {}).title || 'Exam', value: m.percentage })) }];
  }
  res.json(out);
});
