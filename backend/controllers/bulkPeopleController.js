const ExcelJS = require('exceljs');
const multer = require('multer');
const crypto = require('crypto');
const User = require('../models/User');
const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const Department = require('../models/Department');
const Course = require('../models/Course');
const asyncH = require('../utils/async');
const httpError = require('../utils/httpError');
const log = require('../utils/log');

const MAX_ROWS = 200;
const same = (a, b) => String(a) === String(b);
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

const KINDS = {
  student: {
    Profile: Student, id: 'rollNo', idLabel: 'Student ID', file: 'students',
    cols: { name: 'name', email: 'email', rollno: 'rollNo', department: 'department', course: 'course', semester: 'semester', section: 'section', phone: 'phone', password: 'password' },
    required: ['name', 'department', 'course', 'semester'],
    headers: ['Name', 'Email', 'Roll No', 'Department', 'Course', 'Semester', 'Section', 'Phone', 'Password'],
    extras: [['Course', 'course'], ['Semester', 'semester'], ['Section', 'section']],
  },
  faculty: {
    Profile: Faculty, id: 'employeeId', idLabel: 'Employee ID', file: 'faculty',
    cols: { name: 'name', email: 'email', employeeid: 'employeeId', department: 'department', designation: 'designation', phone: 'phone', password: 'password' },
    required: ['name', 'department'],
    headers: ['Name', 'Email', 'Employee ID', 'Department', 'Designation', 'Phone', 'Password'],
    extras: [['Designation', 'designation']],
  },
};

const text = (c) => {
  let v = c && c.value;
  if (v === null || v === undefined) return '';
  if (typeof v === 'object') {
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    v = v.text || v.result || (v.richText ? v.richText.map((t) => t.text).join('') : '') || '';
  }
  return String(v).trim();
};

const sendBook = async (res, wb, name) => {
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
  res.send(Buffer.from(await wb.xlsx.writeBuffer()));
};

module.exports = (kind) => {
  const K = KINDS[kind];

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (req, f, cb) => (/\.xlsx$/i.test(f.originalname) ? cb(null, true) : cb(new Error('Only .xlsx files are allowed'))),
  }).single('file');

  async function nextId(college, dept, cache) {
    const part = kind === 'student' ? ((dept.code || dept.name).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5) || 'STU') : 'FAC';
    const base = part + new Date().getFullYear();
    if (cache[base] === undefined) {
      const last = await K.Profile.findOne({ college, [K.id]: new RegExp('^' + base + '\\d+$') }).sort({ [K.id]: -1 }).select(K.id);
      cache[base] = last ? parseInt(String(last[K.id]).slice(base.length), 10) : 0;
    }
    cache[base] += 1;
    return base + String(cache[base]).padStart(4, '0');
  }

  const template = asyncH(async (req, res) => {
    const college = req.user.college;
    const [depts, courses] = await Promise.all([Department.find({ college }), Course.find({ college }).populate('department', 'name')]);
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet(K.file);
    ws.addRow(K.headers);
    const d0 = depts[0] ? depts[0].name : 'CSE';
    ws.addRow(kind === 'student'
      ? ['Rahul Sharma', 'rahul@example.com', '', d0, courses[0] ? courses[0].name : 'B.Tech', 1, 'A', '9999999999', '']
      : ['Dr. Anita Verma', 'anita@example.com', '', d0, 'Assistant Professor', '9999999999', '']);
    ws.getRow(1).font = { bold: true };
    ws.columns.forEach((c) => { c.width = 20; });
    const help = wb.addWorksheet('Departments & Courses');
    help.addRow(['Department', 'Course']);
    help.getRow(1).font = { bold: true };
    courses.forEach((c) => help.addRow([c.department ? c.department.name : '', c.name]));
    depts.forEach((d) => { if (!courses.some((c) => c.department && same(c.department._id, d._id))) help.addRow([d.name, '']); });
    help.columns.forEach((c) => { c.width = 28; });
    await sendBook(res, wb, `${K.file}_template.xlsx`);
  });

  const importPeople = asyncH(async (req, res) => {
    if (!req.file) throw httpError(400, 'No file uploaded');
    const wb = new ExcelJS.Workbook();
    try { await wb.xlsx.load(req.file.buffer); } catch (e) { throw httpError(400, 'Invalid Excel file'); }
    const ws = wb.worksheets[0];
    if (!ws) throw httpError(400, 'Empty workbook');
    if (ws.rowCount - 1 > MAX_ROWS) throw httpError(400, `Maximum ${MAX_ROWS} rows per upload`);
    const idx = {};
    ws.getRow(1).eachCell((c, i) => { const k = K.cols[norm(text(c))]; if (k) idx[k] = i; });
    K.required.forEach((k) => { if (!idx[k]) throw httpError(400, `Missing column: ${k}`); });

    const college = req.user.college;
    const [depts, courses] = await Promise.all([Department.find({ college }), kind === 'student' ? Course.find({ college }) : []]);
    const cache = {}; const seen = new Set(); const results = [];

    for (let n = 2; n <= ws.rowCount; n++) {
      const row = ws.getRow(n); const g = {};
      Object.keys(idx).forEach((k) => { g[k] = text(row.getCell(idx[k])); });
      if (!Object.values(g).some(Boolean)) continue;
      const out = { row: n, status: 'Failed', name: g.name || '', email: g.email || '', id: g[K.id] || '', password: '', department: g.department || '', message: '' };
      K.extras.forEach(([, f]) => { out[f] = g[f] || ''; });
      let user = null;
      try {
        if (!g.name) throw new Error('Name is required');
        const d = depts.find((x) => norm(x.name) === norm(g.department) || (x.code && norm(x.code) === norm(g.department)));
        if (!d) throw new Error('Department not found');
        let c = null; let sem = null;
        if (kind === 'student') {
          c = courses.find((x) => (norm(x.name) === norm(g.course) || (x.code && norm(x.code) === norm(g.course))) && (!x.department || same(x.department, d._id)));
          if (!c) throw new Error('Course not found in this department');
          sem = Number(g.semester);
          if (!Number.isInteger(sem) || sem < 1 || sem > 12) throw new Error('Semester must be 1-12');
        }
        let pid = g[K.id];
        if (pid) {
          if (seen.has(pid.toLowerCase()) || (await K.Profile.exists({ college, [K.id]: pid }))) throw new Error(`${K.idLabel} already exists`);
        } else {
          do { pid = await nextId(college, d, cache); } while (seen.has(pid.toLowerCase()) || (await K.Profile.exists({ college, [K.id]: pid })));
        }
        const email = (g.email || `${pid.toLowerCase()}@campusone.local`).toLowerCase();
        if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Invalid email');
        const password = g.password || crypto.randomBytes(6).toString('base64url') + 'a1';
        if (password.length < 8) throw new Error('Password must be at least 8 characters');

        user = await User.create({ name: g.name, email, password, role: kind, college, createdBy: req.user._id });
        const base = { college, user: user._id, createdBy: req.user._id, department: d._id, phone: g.phone || '', [K.id]: pid };
        await K.Profile.create(kind === 'student'
          ? { ...base, course: c._id, semester: sem, section: g.section || '' }
          : { ...base, designation: g.designation || '' });
        seen.add(pid.toLowerCase());
        Object.assign(out, { status: 'Created', email, id: pid, password, department: d.name, message: 'OK' });
        if (c) out.course = c.name;
      } catch (e) {
        if (user) await User.deleteOne({ _id: user._id });
        out.message = e.code === 11000 ? 'Duplicate email or ID' : e.message;
      }
      results.push(out);
    }

    const created = results.filter((r) => r.status === 'Created').length;
    log(req, 'create', `${kind}-bulk`, { created, failed: results.length - created });

    const outWb = new ExcelJS.Workbook();
    const sum = outWb.addWorksheet('Summary');
    sum.addRows([['Total rows', results.length], ['Created', created], ['Failed', results.length - created], ['Note', 'Share passwords securely. They are shown only in this file.']]);
    sum.getColumn(1).width = 14; sum.getColumn(2).width = 60;
    const rs = outWb.addWorksheet('Results');
    rs.addRow(['Row', 'Status', 'Name', 'Email (login ID)', K.idLabel, 'Temporary password', 'Department', ...K.extras.map((x) => x[0]), 'Message']);
    rs.getRow(1).font = { bold: true };
    results.forEach((r) => rs.addRow([r.row, r.status, r.name, r.email, r.id, r.password, r.department, ...K.extras.map((x) => r[x[1]]), r.message]));
    rs.columns.forEach((c) => { c.width = 22; });
    await sendBook(res, outWb, `${K.file}_import_result.xlsx`);
  });

  return { upload, template, importPeople };
};