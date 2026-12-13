const jwt = require('jsonwebtoken');

// The token only carries the user id and role; everything else is loaded from the DB.
function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

module.exports = { signToken };
