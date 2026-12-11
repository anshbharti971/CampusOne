const mongoose = require('mongoose');
const M = (n) => require('../models/' + n);
const { subjectIds } = require('../controllers/resourceController');
const httpError = require('../utils/httpError');
const { notifySubjectStudents, notifyAudience } = require('../utils/notify');


const ALL = ['college', 'faculty', 'student'];
const CF = ['college', 'faculty'];
const subjRef = { subject: { model: M('Subject') } };


module.exports = {
  departments: { name: 'department', model: M('Department'), read: ALL, create: ['college'], update: ['college'], delete: ['college'],
        fields: ['name', 'code', 'category', 'hod'], search: ['name', 'code'], filters: ['category'] },
  courses: { name: 'course', model: M('Course'), read: ALL, create: ['college'], update: ['college'], delete: ['college'],
    fields: ['name', 'code', 'department', 'duration'], search: ['name', 'code'], filters: ['department'],
    refs: { department: { model: M('Department') } }, populate: [{ path: 'department', select: 'name' }] },
  subjects: { name: 'subject', model: M('Subject'), read: ALL, create: ['college'], update: ['college'], delete: ['college'],
    fields: ['name', 'code', 'department', 'course', 'semester', 'section', 'faculty'], search: ['name', 'code'], filters: ['course', 'semester', 'faculty'],
    subjectScoped: true, subjectField: '_id',
    refs: { department: { model: M('Department') }, course: { model: M('Course') }, faculty: { model: M('User'), extra: { role: 'faculty' } } },
    populate: [{ path: 'course', select: 'name' }, { path: 'faculty', select: 'name' }] },
  sessions: { name: 'session', model: M('AcademicSession'), read: ALL, create: ['college'], update: ['college'], delete: ['college'],
    fields: ['name', 'startDate', 'endDate', 'isCurrent'], search: ['name'] },
  assignments: { name: 'assignment', model: M('Assignment'), read: ALL, create: CF, update: CF, delete: CF, subjectScoped: true,
    fields: ['subject', 'title', 'description', 'deadline', 'maxMarks', 'fileUrl', 'fileName'], search: ['title'], filters: ['subject'], refs: subjRef,
    populate: [{ path: 'subject', select: 'name code' }],
    afterCreate: async (req, d) => { const s = await M('Subject').findById(d.subject); if (s) await notifySubjectStudents(s, 'New assignment', `${d.title} (${s.name})`); } },
  notes: { name: 'note', model: M('Note'), read: ALL, create: CF, update: CF, delete: CF, subjectScoped: true,
    fields: ['subject', 'title', 'description', 'fileUrl', 'fileName'], search: ['title'], filters: ['subject'], refs: subjRef,
    populate: [{ path: 'subject', select: 'name code' }, { path: 'createdBy', select: 'name' }],
    afterCreate: async (req, d) => { const s = await M('Subject').findById(d.subject); if (s) await notifySubjectStudents(s, 'New study material', `${d.title} (${s.name})`); } },
  quizzes: { name: 'quiz', model: M('Quiz'), read: ALL, create: CF, update: CF, delete: CF, subjectScoped: true,
    fields: ['subject', 'title', 'duration', 'isPublished', 'questions'], search: ['title'], filters: ['subject'], refs: subjRef,
    populate: [{ path: 'subject', select: 'name code' }],
    scope: (req) => (req.user.role === 'student' ? { isPublished: true } : null),
    transform: (req, o) => { if (req.user.role === 'student') o.questions = (o.questions || []).map(({ answer, ...q }) => q); return o; },
    prepare: async (req, body) => {
      if (body.questions !== undefined) {
        if (!Array.isArray(body.questions)) throw httpError(400, 'Questions must be a list');
        body.questions.forEach((q) => { if (!q || !Array.isArray(q.options) || !(q.answer >= 0 && q.answer < q.options.length)) throw httpError(400, 'Each question needs a valid correct option'); });
      }
    } },
  quizattempts: { name: 'quiz attempt', model: M('QuizAttempt'), read: ALL, subjectScoped: true, own: { student: 'student' },
    populate: [{ path: 'quiz', select: 'title' }, { path: 'student', select: 'name' }], filters: ['quiz'] },
  exams: { name: 'examination', model: M('Examination'), read: ALL, create: CF, update: CF, delete: CF, subjectScoped: true,
    fields: ['subject', 'title', 'type', 'date', 'maxMarks'], search: ['title'], filters: ['subject'], refs: subjRef, populate: [{ path: 'subject', select: 'name code' }] },
  marks: { name: 'mark', model: M('Mark'), read: ALL, create: CF, update: CF, delete: CF, subjectScoped: true, facultyAnyEdit: true, own: { student: 'student' },
    fields: ['examination', 'student', 'marks', 'remarks'], updateFields: { default: ['marks', 'remarks'] }, filters: ['examination', 'subject', 'student'],
    refs: { examination: { model: M('Examination') }, student: { model: M('User'), extra: { role: 'student' } } },
    populate: [{ path: 'examination', select: 'title maxMarks' }, { path: 'student', select: 'name' }, { path: 'subject', select: 'name' }],
    prepare: async (req, body, doc) => {
      const ex = await M('Examination').findOne({ _id: body.examination || doc.examination, college: req.user.college });
      if (!ex) throw httpError(400, 'Invalid examination');
      const m = body.marks !== undefined ? Number(body.marks) : doc.marks;
      if (!(m >= 0 && m <= ex.maxMarks)) throw httpError(400, `Marks must be between 0 and ${ex.maxMarks}`);
      body.subject = ex.subject; body.percentage = +((m / ex.maxMarks) * 100).toFixed(2);
      return body;
    } },
  attendance: { name: 'attendance', model: M('Attendance'), read: ALL, create: CF, update: CF, delete: CF, subjectScoped: true, facultyAnyEdit: true, own: { student: 'student' },
    fields: ['subject', 'student', 'date', 'status'], updateFields: { default: ['status'] }, filters: ['subject', 'student', 'date', 'status'],
    refs: { ...subjRef, student: { model: M('User'), extra: { role: 'student' } } },
    populate: [{ path: 'subject', select: 'name code' }, { path: 'student', select: 'name' }], sort: '-date' },
  timetable: { name: 'timetable slot', model: M('Timetable'), read: ALL, create: ['college'], update: ['college'], delete: ['college'], subjectScoped: true,
    fields: ['subject', 'day', 'startTime', 'endTime', 'room'], filters: ['subject', 'day'], refs: subjRef, sort: 'day startTime',
    populate: [{ path: 'subject', select: 'name code faculty', populate: { path: 'faculty', select: 'name' } }] },
  submissions: { name: 'submission', model: M('AssignmentSubmission'), read: ALL, create: ['student'], update: CF, subjectScoped: true, facultyAnyEdit: true, own: { student: 'student' },
    fields: ['assignment', 'text', 'fileUrl', 'fileName'], updateFields: { default: ['marks', 'feedback'] }, filters: ['assignment', 'subject'],
    populate: [{ path: 'assignment', select: 'title maxMarks' }, { path: 'student', select: 'name' }],
    prepare: async (req, body, doc) => {
      if (doc) {
        if (body.marks !== undefined) {
          const a = await M('Assignment').findById(doc.assignment).select('maxMarks');
          const m = Number(body.marks);
          if (!a || !(m >= 0 && m <= a.maxMarks)) throw httpError(400, 'Invalid marks');
        }
        return body;
      }
      if (typeof body.assignment !== 'string' || !mongoose.isValidObjectId(body.assignment)) throw httpError(400, 'Invalid assignment');
      const a = await M('Assignment').findOne({ _id: body.assignment, college: req.user.college, subject: { $in: await subjectIds(req) } });
      if (!a) throw httpError(400, 'Assignment not available');
      if (new Date() > a.deadline) throw httpError(400, 'Deadline has passed');
      body.subject = a.subject; body.student = req.user._id;
      return body;
    } },
  announcements: { name: 'announcement', model: M('Announcement'), read: ['platform', ...ALL], create: ['platform', ...CF], update: ['platform', ...CF], delete: ['platform', ...CF], sharedNull: true,
    fields: ['title', 'body', 'audience'], search: ['title'], populate: [{ path: 'createdBy', select: 'name role' }],
    scope: (req) => (['student', 'faculty'].includes(req.user.role) ? { $or: [{ audience: { $in: ['all', req.user.role] } }, { createdBy: req.user._id }] } : null),
    afterCreate: async (req, d) => { if (d.college) await notifyAudience(d.college, d.audience, 'Announcement', d.title); } },
  notifications: { name: 'notification', model: M('Notification'), read: ['platform', ...ALL], update: ['platform', ...ALL], delete: ['platform', ...ALL],
    own: { platform: 'user', college: 'user', faculty: 'user', student: 'user' }, fields: ['read'], filters: ['read'] },
  tickets: { name: 'support ticket', model: M('SupportTicket'), read: ['platform', ...ALL], create: ALL, update: ['platform'],
    own: { faculty: 'createdBy', student: 'createdBy' }, fields: ['subject', 'message'], updateFields: { default: ['status', 'reply'] }, search: ['subject'], filters: ['status'],
    populate: [{ path: 'college', select: 'name' }, { path: 'createdBy', select: 'name role' }] },
  logs: { name: 'log', model: M('ActivityLog'), read: ['platform', 'college'], populate: [{ path: 'user', select: 'name' }, { path: 'college', select: 'name' }], search: ['action', 'entity'] },
};