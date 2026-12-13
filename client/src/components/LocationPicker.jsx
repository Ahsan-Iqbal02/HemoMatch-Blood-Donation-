import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import { Crosshair, LocateFixed, MapPin } from 'lucide-react';
import { homePin, hospitalPin } from './maps/pins';
import { Button, FieldError } from './ui';

const LAHORE = [31.5204, 74.3587];
const DEFAULT_INSTRUCTIONS = 'Click on the map to drop a pin near your home, or move the map and press “Pin map centre”.';

// Puts the pin wherever the user clicks.
function ClickToPick({ onPick }) {
  useMapEvents({
    click(e) {
      onPick({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}

// Moves the map when the pin changes (e.g. after "Use my location").
function FollowPin({ value }) {
  const map = useMap();
  useEffect(() => {
    if (value) map.setView([value.lat, value.lng], Math.max(map.getZoom(), 14));
  }, [value, map]);
  return null;
}

// value = { lat, lng } or null. onChange receives the new { lat, lng }. error = message to show.
// id names the error message (`${id}-error`); instructions replaces the help text above the map;
// pin = 'home' (a "you are here" dot) or 'hospital' (the dark H pin).
export default function LocationPicker({ id = 'location', value, onChange, error, instructions = DEFAULT_INSTRUCTIONS, pin = 'home' }) {
  const errorId = `${id}-error`;
  const [map, setMap] = useState(null); // the Leaflet map, once it has loaded
  const [geoError, setGeoError] = useState('');
  const [locating, setLocating] = useState(false);

  function locateMe() {
    if (!navigator.geolocation) {
      setGeoError('Your browser cannot share location. Click on the map instead.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoError('');
        setLocating(false);
        onChange({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        setGeoError('Could not get your location. Click on the map instead.');
        setLocating(false);
      },
      { timeout: 10000 } // give up after 10 seconds so the button never spins forever
    );
  }

  // Keyboard-friendly option: move the map with the arrow keys, then pin its centre.
  function pinMapCentre() {
    const centre = map.getCenter();
    setGeoError('');
    onChange({ lat: centre.lat, lng: centre.lng });
  }

  const message = error || geoError;
  const describedBy = message ? errorId : undefined;

  return (
    <div>
      <p className="mb-3 text-sm text-gray-600">{instructions}</p>
      <div className="mb-3 flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" icon={LocateFixed} loading={locating} onClick={locateMe}
          aria-describedby={describedBy}>
          Use my location
        </Button>
        <Button variant="secondary" size="sm" icon={Crosshair} disabled={!map} onClick={pinMapCentre}
          aria-describedby={describedBy}>
          Pin map centre
        </Button>
      </div>

      {/* The border lives on this wrapper: react-leaflet ignores className changes on MapContainer.
          Same look and rules as MapView: muted tiles, scroll-wheel zoom off, brand pins. */}
      <div className={`overflow-hidden rounded-2xl border ${message ? 'border-brand-500' : 'border-gray-200'}`}>
        <MapContainer ref={setMap} center={LAHORE} zoom={12} scrollWheelZoom={false} className="z-0 h-64 w-full sm:h-72">
          <TileLayer
            className="map-tiles"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickToPick onPick={onChange} />
          <FollowPin value={value} />
          {value && (
            <Marker position={[value.lat, value.lng]} icon={pin === 'hospital' ? hospitalPin() : homePin()}
              title={pin === 'hospital' ? 'Hospital location' : 'Your location'} />
          )}
        </MapContainer>
      </div>

      {message && <FieldError id={errorId}>{message}</FieldError>}
      {value && (
        <p className="mt-1.5 flex items-center gap-1 text-xs text-gray-500">
          <MapPin size={12} aria-hidden="true" />
          Pinned at {value.lat.toFixed(4)}, {value.lng.toFixed(4)}
        </p>
      )}
    </div>
  );
}
