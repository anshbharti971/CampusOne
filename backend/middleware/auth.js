const jwt = require('jsonwebtoken');
const User = require('../models/User');
const College = require('../models/College');
exports.protect = async (req, res, next) => {
  try {
    const h = req.headers.authorization || '';
    const t = h.startsWith('Bearer ') ? h.slice(7) : null;
    if (!t) return res.status(401).json({ message: 'Not authenticated' });
    let d;
    try { d = jwt.verify(t, process.env.JWT_SECRET); } catch { return res.status(401).json({ message: 'Invalid or expired token' }); }
    const u = await User.findById(d.id);
    if (!u || !u.isActive) return res.status(401).json({ message: 'Account unavailable' });
    if (u.passwordChangedAt && d.iat < Math.floor(u.passwordChangedAt.getTime() / 1000)) return res.status(401).json({ message: 'Password changed, please log in again' });
    if (u.college) {
      const c = await College.findById(u.college).select('isActive');
      if (!c || !c.isActive) return res.status(403).json({ message: 'College account is deactivated' });
    }
    req.user = u; next();
  } catch (e) { next(e); }
};
exports.authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ message: 'You do not have permission for this action' });