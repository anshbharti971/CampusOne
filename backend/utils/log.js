const ActivityLog = require('../models/ActivityLog');
module.exports = (req, action, entity, meta = {}) => {
  const u = req.user || {};
  ActivityLog.create({ user: u._id, role: u.role, college: u.college || null, action, entity, meta, ip: req.ip }).catch(() => {});
};
