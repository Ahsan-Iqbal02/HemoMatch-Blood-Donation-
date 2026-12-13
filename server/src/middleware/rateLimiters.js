const rateLimit = require('express-rate-limit');

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

// Slows down password guessing.
const loginLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Please try again in 15 minutes.' },
});

// Stops one person creating lots of fake accounts.
const registerLimiter = rateLimit({
  windowMs: ONE_HOUR,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many sign-ups from this device. Please try again later.' },
});

// Stops one requester flooding donors with blood requests: 10 posted requests per hour.
// Counted per ACCOUNT (this runs after `protect`, so req.user is known), so people sharing
// Wi-Fi don't block each other, and only successful posts count, so form mistakes don't.
const requestLimiter = rateLimit({
  windowMs: ONE_HOUR,
  limit: 10,
  keyGenerator: (req) => req.user._id.toString(),
  skipFailedRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'You have posted too many requests. Please try again in an hour.' },
});

module.exports = { loginLimiter, registerLimiter, requestLimiter };
