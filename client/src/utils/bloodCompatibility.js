// Blood group compatibility (from HEMOMATCH_SPEC.md → Smart matching).
// Read as: a patient with blood group X can RECEIVE FROM these donor groups.
import { BLOOD_GROUPS } from './constants';

export const CAN_RECEIVE_FROM = {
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
export function canDonateTo(donorGroup) {
  return BLOOD_GROUPS.filter((patientGroup) => CAN_RECEIVE_FROM[patientGroup].includes(donorGroup));
}
