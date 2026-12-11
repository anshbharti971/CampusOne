const mongoose = require('mongoose');
const Subject = require('../models/Subject');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const asyncH = require('../utils/async');
const httpError = require('../utils/httpError');
const log = require('../utils/log');
const { subjectIds } = require('./resourceController');


async function ownSubject(req, id) {
  if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) throw httpError(400, 'Invalid subject');
  const s = await Subject.findOne({ _id: id, college: req.user.college });
  if (!s) throw httpError(404, 'Subject not found');
  if (req.user.role === 'faculty' && !(await subjectIds(req)).some((i) => String(i) === String(s._id))) throw httpError(403, 'Not your subject');
  return s;
}
async function subjectStudents(s) {
  const f = { college: s.college, course: s.course, semester: s.semester };
  if (s.section) f.section = s.section;
  const ps = await Student.find(f).populate('user', 'name isActive').sort('rollNo');
  return ps.filter((p) => p.user && p.user.isActive).map((p) => ({ _id: p.user._id, name: p.user.name, rollNo: p.rollNo }));
}
exports.students = asyncH(async (req, res) => res.json(await subjectStudents(await ownSubject(req, req.params.id))));


exports.bulkAttendance = asyncH(async (req, res) => {
  const { subject, date, records } = req.body;
  const s = await ownSubject(req, subject);
  const d = new Date(date); if (isNaN(d)) throw httpError(400, 'Invalid date');
  d.setUTCHours(0, 0, 0, 0);
  if (!Array.isArray(records) || !records.length) throw httpError(400, 'No records');
  if (records.length > 500) throw httpError(400, 'Too many records');
  const valid = new Set((await subjectStudents(s)).map((x) => String(x._id)));
  const ops = records.filter((r) => r && valid.has(String(r.student)) && ['present', 'absent', 'late'].includes(r.status)).map((r) => ({
    updateOne: { filter: { subject: s._id, student: String(r.student), date: d },
      update: { $set: { status: r.status, college: s.college }, $setOnInsert: { createdBy: req.user._id } }, upsert: true } }));
  if (!ops.length) throw httpError(400, 'No valid records');
  await Attendance.bulkWrite(ops);
  log(req, 'bulk_attendance', 'attendance', { subject: s._id, count: ops.length });
  res.json({ message: `Attendance saved for ${ops.length} students` });
});


exports.attemptQuiz = asyncH(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(400, 'Invalid quiz');
  const quiz = await Quiz.findOne({ _id: req.params.id, college: req.user.college, isPublished: true, subject: { $in: await subjectIds(req) } });
  if (!quiz) throw httpError(404, 'Quiz not available');
  if (await QuizAttempt.exists({ quiz: quiz._id, student: req.user._id })) throw httpError(409, 'Quiz already attempted');
  const answers = Array.isArray(req.body.answers) ? req.body.answers.slice(0, quiz.questions.length).map(Number) : [];
  let score = 0; quiz.questions.forEach((q, i) => { if (answers[i] === q.answer) score++; });
  const a = await QuizAttempt.create({ college: quiz.college, quiz: quiz._id, subject: quiz.subject, student: req.user._id, answers, score, total: quiz.questions.length, createdBy: req.user._id });
  res.status(201).json({ score: a.score, total: a.total });
});