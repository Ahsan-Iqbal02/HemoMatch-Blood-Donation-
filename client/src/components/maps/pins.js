// Custom map markers. Leaflet's divIcon turns a small HTML string into a marker;
// the styles (.hm-pin, .hm-home) are in index.css.
//
// Pin geometry: the pin is a square whose bottom-left corner is the sharp tip, rotated -45°
// around that corner (transform-origin: 0 100%). So the tip is the box's bottom-left point,
// i.e. iconAnchor [0, size], and the pin rises about size × 1.41 above it.
import L from 'leaflet';

// Labels go into HTML, so make sure they can't contain tags.
const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function teardrop(size, classes, label) {
  return L.divIcon({
    className: '', // removes Leaflet's default white square
    iconSize: [size, size],
    iconAnchor: [0, size], // the tip points at the exact spot
    popupAnchor: [0, -Math.round(size * 1.45)], // just above the pin's round top
    html: `<div class="${classes}" style="width:${size}px;height:${size}px"><span>${escapeHtml(label)}</span></div>`,
  });
}

// A red teardrop pin with a short label (e.g. a blood group).
export function bloodPin(label, { selected = false, critical = false } = {}) {
  const classes = ['hm-pin', selected && 'hm-pin--selected', critical && 'hm-pin--critical'].filter(Boolean).join(' ');
  return teardrop(36, classes, label);
}

// A dark pin for a hospital.
export function hospitalPin() {
  return teardrop(38, 'hm-pin hm-pin--hospital', 'H');
}

// "You are here" dot for the donor's own location.
export function homePin() {
  return L.divIcon({
    className: '',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -12],
    html: '<div class="hm-home"></div>',
  });
}
