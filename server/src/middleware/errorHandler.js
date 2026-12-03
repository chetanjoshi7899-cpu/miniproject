const multer = require('multer');

function notFoundHandler(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        message: `File too large. Maximum size per image is ${process.env.MAX_FILE_SIZE_MB || 5} MB.`,
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        message: `Too many files uploaded. Maximum allowed is ${process.env.MAX_FILES_PER_UPLOAD || 5} images.`,
      });
    }
    return res.status(400).json({ message: err.message });
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages[0] || 'Validation failed', errors: messages });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid resource identifier format.' });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({ message: `An account or record with this ${field} already exists.` });
  }

  const status = err.statusCode || 500;
  if (status >= 500) {
    console.error('Server error:', err);
  }
  res.status(status).json({
    message: err.message || 'Internal server error',
  });
}

module.exports = { notFoundHandler, errorHandler };
