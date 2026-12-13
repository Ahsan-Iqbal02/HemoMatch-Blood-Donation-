const { validationResult } = require('express-validator');

// Runs after express-validator rules. Stops the request with 400 if any rule failed.
function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array().map((e) => ({ field: e.path, message: e.msg }));
  res.status(400).json({ message: errors[0].message, errors });
}

module.exports = validate;
