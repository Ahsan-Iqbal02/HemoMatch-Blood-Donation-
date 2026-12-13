import { useEffect } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * A ready-styled Leaflet map (OpenStreetMap tiles). Put Markers, Circles etc. inside.
 *   <MapView center={[lat, lng]} bounds={[[lat, lng], …]} className="h-80">
 *     <Marker position={[lat, lng]} icon={bloodPin('O-')} />
 *   </MapView>
 * - bounds:  zooms the map so all these points are visible
 * - flyTo:   [lat, lng] to glide to (e.g. the item picked in a list)
 * - flyKey:  change it (e.g. a counter) to glide there AGAIN, even to the same point
 * Scroll-wheel zoom is off, so scrolling the page never gets "stuck" on the map.
 */
export default function MapView({ center, zoom = 13, bounds, flyTo, flyKey, className = '', children }) {
  return (
    <div className={`overflow-hidden rounded-2xl border border-gray-200 ${className}`}>
      <MapContainer center={center} zoom={zoom} scrollWheelZoom={false} className="z-0 h-full w-full">
        <TileLayer
          className="map-tiles"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {bounds && <FitBounds bounds={bounds} />}
        {flyTo && <FlyTo position={flyTo} flyKey={flyKey} />}
        {children}
      </MapContainer>
    </div>
  );
}

// Zooms to show every point (once per set of points).
function FitBounds({ bounds }) {
  const map = useMap();
  const key = JSON.stringify(bounds);
  useEffect(() => {
    if (bounds.length === 1) map.setView(bounds[0], 14);
    else if (bounds.length > 1) map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key]);
  return null;
}

// Glides to a point (or jumps there, for people who prefer less motion).
function FlyTo({ position, flyKey }) {
  const map = useMap();
  const [lat, lng] = position;
  useEffect(() => {
    const zoom = Math.max(map.getZoom(), 14);
    if (prefersReducedMotion()) map.setView([lat, lng], zoom);
    else map.flyTo([lat, lng], zoom, { duration: 0.8 });
  }, [map, lat, lng, flyKey]);
  return null;
}
