const Notification = require('../models/Notification');
const Student = require('../models/Student');
const User = require('../models/User');
exports.notifyUsers = async (userIds, college, title, message) => {
  if (!userIds.length) return;
  await Notification.insertMany(userIds.map((user) => ({ user, college, title, message }))).catch(() => {});
};
exports.notifySubjectStudents = async (subject, title, message) => {
  const profiles = await Student.find({ college: subject.college, course: subject.course, semester: subject.semester }).select('user');
  await exports.notifyUsers(profiles.map((p) => p.user), subject.college, title, message);
};
exports.notifyAudience = async (college, audience, title, message) => {
  const roles = audience === 'all' ? ['student', 'faculty'] : [audience];
  const users = await User.find({ college, role: { $in: roles }, isActive: true }).select('_id');
  await exports.notifyUsers(users.map((u) => u._id), college, title, message);
};
