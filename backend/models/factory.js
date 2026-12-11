const mongoose = require('mongoose');
const ref = (m, extra = {}) => ({ type: mongoose.Schema.Types.ObjectId, ref: m, ...extra });
function make(name, def, opts = {}) {
  if (!def.createdBy) def.createdBy = ref('User');
  const s = new mongoose.Schema(def, { timestamps: true });
  (opts.indexes || []).forEach(([f, o]) => s.index(f, o || {}));
  if (opts.setup) opts.setup(s);
  return mongoose.model(name, s);
}
module.exports = { make, ref, mongoose };
