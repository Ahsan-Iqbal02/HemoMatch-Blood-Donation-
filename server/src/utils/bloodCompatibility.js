// Blood group compatibility (from HEMOMATCH_SPEC.md → Smart matching).
// Read as: a patient with blood group X can RECEIVE FROM these donor groups.
// (The client has the same table in client/src/utils/bloodCompatibility.js.)
const { BLOOD_GROUPS } = require('./constants');

const CAN_RECEIVE_FROM = {
  'O-': ['O-'],
  'O+': ['O+', 'O-'],
  'A-': ['A-', 'O-'],
  'A+': ['A+', 'A-', 'O+', 'O-'],
  'B-': ['B-', 'O-'],
  'B+': ['B+', 'B-', 'O+', 'O-'],
  'AB-': ['AB-', 'A-', 'B-', 'O-'],
  'AB+': [...BLOOD_GROUPS], // universal recipient
};

// The other direction: which patients can a donor with this group give to?
function canDonateTo(donorGroup) {
  return BLOOD_GROUPS.filter((patientGroup) => CAN_RECEIVE_FROM[patientGroup].includes(donorGroup));
}

module.exports = { CAN_RECEIVE_FROM, canDonateTo };
