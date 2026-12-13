// Turns { lat, lng } from a form into a GeoJSON Point for MongoDB.
// NOTE: GeoJSON stores [longitude, latitude] — longitude first!
function toPoint({ lat, lng }) {
  return { type: 'Point', coordinates: [Number(lng), Number(lat)] };
}

// Straight-line distance in km between two GeoJSON points (the "haversine" formula —
// it accounts for the Earth being round).
function distanceKm(pointA, pointB) {
  const [lng1, lat1] = pointA.coordinates;
  const [lng2, lat2] = pointB.coordinates;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)); // 6371 km = Earth's radius
}

// A donor's "area": their point rounded to 2 decimal places, i.e. a grid of about 1 km
// (0.01° of latitude ≈ 1.1 km; of longitude ≈ 0.95 km in Lahore).
const AREA_DECIMALS = 2;
function toAreaPoint(point) {
  const round = (n) => Number(n.toFixed(AREA_DECIMALS));
  const [lng, lat] = point.coordinates;
  return { type: 'Point', coordinates: [round(lng), round(lat)] };
}

module.exports = { toPoint, distanceKm, toAreaPoint, AREA_DECIMALS };
