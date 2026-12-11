const router = require('express').Router();
const mongoose = require('mongoose');
const { protect } = require('../middleware/auth');
const { build } = require('../controllers/resourceController');
const defs = require('./defs');
router.use(protect);
Object.entries(defs).forEach(([path, def]) => {
  const c = build(def); const r = require('express').Router();
  r.param('id', (req, res, next, id) => (mongoose.isValidObjectId(id) ? next() : res.status(404).json({ message: 'Not found' })));
  r.get('/', c.allow('read'), c.list);
  r.get('/:id', c.allow('read'), c.getOne);
  if (def.create) r.post('/', c.allow('create'), c.create);
  if (def.update) r.put('/:id', c.allow('update'), c.update);
  if (def.delete) r.delete('/:id', c.allow('delete'), c.remove);
  router.use('/' + path, r);
});
module.exports = router;