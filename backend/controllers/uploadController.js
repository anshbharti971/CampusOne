const multer = require('multer');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const dir = path.join(__dirname, '..', 'uploads'); fs.mkdirSync(dir, { recursive: true });
const ALLOWED = { '.pdf': 'application/pdf', '.doc': 1, '.docx': 1, '.ppt': 1, '.pptx': 1, '.xls': 1, '.xlsx': 1, '.txt': 'text/plain', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.zip': 1 };
const upload = multer({
  storage: multer.diskStorage({ destination: dir, filename: (req, f, cb) => cb(null, crypto.randomBytes(16).toString('hex') + path.extname(f.originalname).toLowerCase()) }),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, f, cb) => {
    if (ALLOWED[path.extname(f.originalname).toLowerCase()]) return cb(null, true);
    const e = new Error('Unsupported file type'); e.status = 400; cb(e);
  },
}).single('file');
exports.upload = upload;
exports.respond = (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
  res.status(201).json({ url: '/uploads/' + req.file.filename, name: req.file.originalname.slice(0, 120) });
};