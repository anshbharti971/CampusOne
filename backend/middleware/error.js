module.exports = (err, req, res, next) => {
  let status = err.status || 500, message = err.message || 'Server error';
  if (err.name === 'ValidationError') { status = 400; message = Object.values(err.errors).map((e) => e.message).join(', '); }
  else if (err.name === 'CastError') { status = 400; message = `Invalid value for ${err.path}`; }
  else if (err.code === 11000) { status = 409; message = 'A record with these details already exists'; }
  else if (err.name === 'MulterError') { status = 400; message = err.message; }
  if (status >= 500) { console.error(err); message = process.env.NODE_ENV === 'production' ? 'Server error' : message; }
  res.status(status).json({ message });
};
