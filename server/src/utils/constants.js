// Shared constants used by models, validators and controllers.

const ROLES = ['donor', 'requester', 'admin'];

// Stored with a plain ASCII minus sign ("A-") so they are easy to type and query.
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

// Date-only values (date of birth, donation date, "needed by") are calendar days in this time zone.
// HemoMatch serves Lahore, so "today" means today in Pakistan, even when the server runs in UTC.
const APP_TIME_ZONE = process.env.APP_TIME_ZONE || 'Asia/Karachi';

// Defaults for the admin Settings (the admin can change them in Phase 5).
const DEFAULT_DONATION_GAP_DAYS = 180; // 6 months between donations
const DEFAULT_REQUEST_EXPIRY_HOURS = 48; // requests expire after 2 days unless renewed
const DEFAULT_MATCH_RADIUS_KM = 10;

const DONOR_MIN_AGE = 18;
const DONOR_MAX_AGE = 60;
const DONOR_MIN_WEIGHT_KG = 50;

// Blood requests
const URGENCY_LEVELS = ['critical', 'urgent', 'normal'];
const REQUEST_STATUSES = ['open', 'fulfilled', 'expired', 'removed'];
const RENEWABLE_STATUSES = ['open', 'expired']; // a requester can renew these
const FULFILLABLE_STATUSES = ['open', 'expired']; // …and mark these as fulfilled
const RESPONSE_STATUSES = ['accepted', 'declined']; // a donor's answer to a request
const MAX_CONFIRMED_DONORS = 20; // donors that can be confirmed for one request

// Live update (Socket.io) event names — the client uses the same names (client/src/utils/constants.js)
const EVENTS = {
  NEW_REQUEST: 'request:new', // to a donor: a new request matches you
  RESPONSE: 'request:response', // to a requester: a donor accepted/declined
  CLOSED: 'request:closed', // to donors: a request they were alerted about is fulfilled
  DONATION_RECORDED: 'donation:recorded', // to a donor: the requester confirmed your donation
};
const MAX_UNITS = 10;
const MAX_NOTES_LENGTH = 500;
const MAX_NEEDED_BY_DAYS = 90; // "needed by" can't be more than 90 days away

// Matching
const MAX_DONORS_NOTIFIED = 50; // only the 50 nearest matching donors get an email per request
const MAX_REQUESTS_SHOWN = 50; // a donor sees at most the 50 nearest matching requests

module.exports = {
  APP_TIME_ZONE,
  ROLES,
  BLOOD_GROUPS,
  DEFAULT_DONATION_GAP_DAYS,
  DEFAULT_REQUEST_EXPIRY_HOURS,
  DEFAULT_MATCH_RADIUS_KM,
  DONOR_MIN_AGE,
  DONOR_MAX_AGE,
  DONOR_MIN_WEIGHT_KG,
  URGENCY_LEVELS,
  REQUEST_STATUSES,
  RENEWABLE_STATUSES,
  FULFILLABLE_STATUSES,
  RESPONSE_STATUSES,
  MAX_CONFIRMED_DONORS,
  EVENTS,
  MAX_UNITS,
  MAX_NOTES_LENGTH,
  MAX_NEEDED_BY_DAYS,
  MAX_DONORS_NOTIFIED,
  MAX_REQUESTS_SHOWN,
};
