// 404 for unknown API routes
function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Catches any error thrown in a route (Express 5 forwards async errors here automatically).
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Duplicate unique field, e.g. an email that is already registered
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({ message: `That ${field} is already registered.` });
  }

  if (err.name === 'ValidationError') {
    const first = Object.values(err.errors)[0];
    return res.status(400).json({ message: first ? first.message : 'Invalid data.' });
  }

  // Two requests changed the same document at once (see optimisticConcurrency in DonorProfile).
  if (err.name === 'VersionError') {
    return res.status(409).json({ message: 'Your profile was changed at the same time. Please refresh and try again.' });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid ${err.path}.` });
  }

  // Errors made with httpError(status, message) are expected: send their message as-is.
  if (err.status) {
    return res.status(err.status).json({ message: err.message });
  }

  // Anything else is a bug: log it, but don't leak details to the user.
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server.' });
}

module.exports = { notFound, errorHandler };
