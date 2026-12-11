const Student = require('../models/Student');
const Subject = require('../models/Subject');
const asyncH = require('../utils/async');
const log = require('../utils/log');
const httpError = require('../utils/httpError');

const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pick = (o = {}, keys = []) => keys.reduce((a, k) => (o[k] !== undefined ? ((a[k] = o[k]), a) : a), {});
const same = (a, b) => String(a) === String(b);

async function subjectIds(req) {
  if (req._sids) return req._sids;
  const u = req.user; const f = { college: u.college };
  if (u.role === 'faculty') f.faculty = u._id;
  else if (u.role === 'student') {
    const p = await Student.findOne({ user: u._id });
    if (!p) return (req._sids = []);
    f.course = p.course; f.semester = p.semester; f.$or = [{ section: p.section }, { section: '' }, { section: null }];
  }
  req._sids = (await Subject.find(f).select('_id')).map((s) => s._id);
  return req._sids;
}

async function buildFilter(req, def) {
  const u = req.user; const and = [];
  if (u.role !== 'platform') {
    and.push(def.sharedNull ? { $or: [{ college: u.college }, { college: null }] } : { college: u.college });
  }
  if (def.subjectScoped && ['faculty', 'student'].includes(u.role)) and.push({ [def.subjectField || 'subject']: { $in: await subjectIds(req) } });
  const own = def.own && def.own[u.role];
  if (own) and.push({ [own]: u._id });
  if (def.scope) { const s = await def.scope(req); if (s) and.push(s); }
  (def.filters || []).forEach((k) => { if (req.query[k]) and.push({ [k]: String(req.query[k]) }); });
  if (req.query.q && def.search) and.push({ $or: def.search.map((k) => ({ [k]: new RegExp(esc(String(req.query.q).slice(0, 60)), 'i') })) });
  return and.length ? { $and: and } : {};
}

function build(def) {
  const M = def.model;
  const allow = (op) => (req, res, next) => (def[op] || []).includes(req.user.role) ? next() : res.status(403).json({ message: 'Forbidden' });
  const populate = def.populate || [];
  const out = (req, d) => { const o = d.toObject ? d.toObject() : d; return def.transform ? def.transform(req, o) : o; };

  async function checkRefs(req, body) {
    for (const [field, r] of Object.entries(def.refs || {})) {
      if (body[field] === undefined || body[field] === null || body[field] === '') continue;
      const ok = await r.model.exists({ _id: body[field], college: req.user.college, ...(r.extra || {}) });
      if (!ok) throw httpError(400, `Invalid ${field}`);
    }
  }

  const list = asyncH(async (req, res) => {
    const f = await buildFilter(req, def);
    const page = Math.max(1, +req.query.page || 1), limit = Math.min(1000, Math.max(1, +req.query.limit || 10));
    let sort = def.sort || '-createdAt';
    const s = String(req.query.sort || '');
    if (/^-?[a-zA-Z]+$/.test(s) && M.schema.path(s.replace('-', ''))) sort = s;
    const [data, total] = await Promise.all([
      M.find(f).populate(populate).sort(sort).skip((page - 1) * limit).limit(limit),
      M.countDocuments(f),
    ]);
    res.json({ data: data.map((d) => out(req, d)), total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  });

  const getOne = asyncH(async (req, res) => {
    const d = await M.findOne({ $and: [{ _id: req.params.id }, await buildFilter(req, def)] }).populate(populate);
    if (!d) throw httpError(404, 'Not found');
    res.json(out(req, d));
  });

  const create = asyncH(async (req, res) => {
    const u = req.user;
    let body = pick(req.body, def.fields);
    if (def.createFields && def.createFields[u.role]) body = pick(req.body, def.createFields[u.role]);
    body.college = u.role === 'platform' ? null : u.college;
    body.createdBy = u._id;
    await checkRefs(req, body);
    if (def.prepare) body = (await def.prepare(req, body, null)) || body;
    if (def.subjectScoped && u.role === 'faculty' && !(await subjectIds(req)).some((i) => same(i, body.subject)))
      throw httpError(403, 'You are not assigned to this subject');
    const doc = await M.create(body);
    log(req, 'create', def.name, { id: doc._id });
    if (def.afterCreate) def.afterCreate(req, doc).catch((e) => console.error('afterCreate', e.message));
    res.status(201).json(out(req, await doc.populate(populate)));
  });

  const writable = async (req) => {
    const doc = await M.findOne({ $and: [{ _id: req.params.id }, await buildFilter(req, def)] });
    if (!doc) throw httpError(404, 'Not found');
    const u = req.user;
    if (u.role !== 'platform' && !same(doc.college, u.college)) throw httpError(403, 'Forbidden');
    if (u.role === 'faculty' && !def.facultyAnyEdit && doc.createdBy && !same(doc.createdBy, u._id)) throw httpError(403, 'You can only modify your own records');
    return doc;
  };

  const update = asyncH(async (req, res) => {
    const doc = await writable(req);
    let body = pick(req.body, (def.updateFields && (def.updateFields[req.user.role] || def.updateFields.default)) || def.fields);
    await checkRefs(req, body);
    if (def.prepare) body = (await def.prepare(req, body, doc)) || body;
    if (def.subjectScoped && req.user.role === 'faculty' && body.subject && !(await subjectIds(req)).some((i) => same(i, body.subject)))
      throw httpError(403, 'You are not assigned to this subject');
    doc.set(body); await doc.save();
    log(req, 'update', def.name, { id: doc._id });
    res.json(out(req, await doc.populate(populate)));
  });

  const remove = asyncH(async (req, res) => {
    const doc = await writable(req);
    await doc.deleteOne();
    log(req, 'delete', def.name, { id: doc._id });
    res.json({ message: 'Deleted' });
  });

  return { allow, list, getOne, create, update, remove };
}
module.exports = { build, buildFilter, subjectIds, pick };
