// Values shared across the app. Keep these in sync with server/src/utils/constants.js.

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

// Where each role lands after logging in.
export const DASHBOARD_PATH = {
  donor: '/donor',
  requester: '/requester',
  admin: '/admin',
};

export const ROLE_LABELS = {
  donor: 'Donor',
  requester: 'Requester',
  admin: 'Admin',
};

// Donor rules
export const DONOR_MIN_AGE = 18;
export const DONOR_MAX_AGE = 60;
export const DONOR_MIN_WEIGHT_KG = 50;

// Blood requests
export const MAX_UNITS = 10;
export const MAX_NOTES_LENGTH = 500;
export const MAX_NEEDED_BY_DAYS = 90;
export const RENEWABLE_STATUSES = ['open', 'expired'];
export const FULFILLABLE_STATUSES = ['open', 'expired'];

// Live update (Socket.io) event names — must match server/src/utils/constants.js
export const EVENTS = {
  NEW_REQUEST: 'request:new', // donor: a new request matches you
  RESPONSE: 'request:response', // requester: a donor accepted/declined
  CLOSED: 'request:closed', // donor: a request you were alerted about was fulfilled
  DONATION_RECORDED: 'donation:recorded', // donor: your donation was confirmed
};
