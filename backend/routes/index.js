const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { protect, authorize } = require('../middleware/auth');
const auth = require('../controllers/authController');
const extra = require('../controllers/extraController');
const stats = require('../controllers/statsController');
const ai = require('../controllers/aiController');
const up = require('../controllers/uploadController');
const colleges = require('../controllers/collegeController');
const people = require('../controllers/peopleController');
const bulkPeople = require('../controllers/bulkPeopleController');



const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: { message: 'Too many attempts, try later' } });
const sensitive = rateLimit({ windowMs: 15 * 60 * 1000, max: 8, message: { message: 'Too many requests, try later' } });
const aiLimiter = rateLimit({ windowMs: 60 * 1000, max: 15 });
const uploadLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, message: { message: 'Too many uploads, try later' } });



router.get('/health', (req, res) => res.json({ ok: true }));
router.post('/auth/platform-login', loginLimiter, auth.platformLogin);
router.post('/auth/college-login', loginLimiter, auth.collegeLogin);
router.post('/auth/login', loginLimiter, auth.memberLogin);
router.post('/auth/forgot-password', sensitive, auth.forgotPassword);
router.post('/auth/reset-password/:token', sensitive, auth.resetPassword);
router.get('/auth/me', protect, auth.me);
router.put('/auth/profile', protect, auth.updateProfile);
router.put('/auth/password', protect, sensitive, auth.changePassword);



router.get('/stats/dashboard', protect, stats.dashboard);



router.get('/ai/status', protect, ai.status);
router.post('/ai/chat', protect, authorize('student', 'faculty'), aiLimiter, ai.chat);



router.post('/upload', protect, authorize('college', 'faculty', 'student'), uploadLimiter, (req, res, next) => up.upload(req, res, (e) => (e ? next(e) : up.respond(req, res))));



router.get('/colleges', protect, authorize('platform'), colleges.list);
router.post('/colleges', protect, authorize('platform'), colleges.create);
router.put('/colleges/:id', protect, authorize('platform'), colleges.update);



['student', 'faculty'].forEach((kind) => {
  const b = bulkPeople(kind); const base = kind === 'student' ? '/students' : '/faculty';
  router.get(base + '/template', protect, authorize('college'), b.template);
  router.post(base + '/bulk', protect, authorize('college'), (req, res, next) => b.upload(req, res, (e) => (e ? next(e) : next())), b.importPeople);
});



['student', 'faculty'].forEach((kind) => {
  const p = people(kind); const base = kind === 'student' ? '/students' : '/faculty';
  router.get(base, protect, authorize('platform', 'college', 'faculty'), p.list);
  router.post(base, protect, authorize('college'), p.create);
  router.put(base + '/:id', protect, authorize('college'), p.update);
  router.delete(base + '/:id', protect, authorize('college'), p.remove);
});



router.get('/subjects/:id/students', protect, authorize('college', 'faculty'), extra.students);
router.post('/attendance/bulk', protect, authorize('college', 'faculty'), extra.bulkAttendance);
router.post('/quizzes/:id/attempt', protect, authorize('student'), extra.attemptQuiz);



router.use(require('./resources'));
module.exports = router;