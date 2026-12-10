// Rough distance between two people, for "12 km away" on cards.
// Only a rounded figure is ever shown, never anyone's exact spot.

const toRad = (deg) => (deg * Math.PI) / 180;

export const distanceKm = (a, b) => {
  const lat1 = Number(a?.location_lat), lon1 = Number(a?.location_lon);
  const lat2 = Number(b?.location_lat), lon2 = Number(b?.location_lon);
  if (![lat1, lon1, lat2, lon2].every(Number.isFinite) || (!lat1 && !lon1) || (!lat2 && !lon2)) return null;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
};

export const describeDistance = (km) => {
  if (km == null) return null;
  if (km < 1) return 'Under 1 km away';
  if (km < 100) return `${Math.round(km)} km away`;
  return `${Math.round(km / 10) * 10} km away`;
};
