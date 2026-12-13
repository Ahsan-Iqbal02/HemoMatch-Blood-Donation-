// Small helpers for putting server locations on a Leaflet map.

// GeoJSON from the server stores [longitude, latitude]; Leaflet wants [latitude, longitude].
export function toLatLng(point) {
  const [lng, lat] = point.coordinates;
  return [lat, lng];
}

// The corners of a box around a circle of `km` radius, so the map can zoom to show all of it.
// (1° of latitude ≈ 111.2 km; a degree of longitude shrinks towards the poles.)
export function radiusBounds([lat, lng], km) {
  const dLat = km / 111.2;
  const dLng = km / (111.2 * Math.cos((lat * Math.PI) / 180));
  return [[lat - dLat, lng - dLng], [lat + dLat, lng + dLng]];
}

// Style of the dashed "search area" circle.
export const SEARCH_AREA_STYLE = { color: '#e11d48', weight: 1, fillColor: '#f43f5e', fillOpacity: 0.07, dashArray: '6 6' };
