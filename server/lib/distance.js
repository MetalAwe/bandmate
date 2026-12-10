// Rough distances between members. Other people's coordinates never leave
// the server: routes send only `distance_km`, worked out here.
//
// Both points are first snapped to a grid of about 1 km, and the result is
// rounded into coarse steps, so even many distances from many positions
// can't pin someone down much closer than a neighbourhood.

const GRID = 0.01; // degrees, about 1.1 km north-south
const snap = (deg) => Math.round(deg / GRID) * GRID;
const toRad = (deg) => (deg * Math.PI) / 180;

const pointOf = (row) => {
  const lat = Number(row?.location_lat);
  const lon = Number(row?.location_lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || (lat === 0 && lon === 0)) return null;
  if (row.location_lat === null || row.location_lon === null) return null;
  return { lat: snap(lat), lon: snap(lon) };
};

const roughKm = (km) => {
  if (km < 1) return 0; // shown as "Under 1 km away"
  if (km < 20) return Math.round(km);
  if (km < 100) return Math.round(km / 5) * 5;
  return Math.round(km / 10) * 10;
};

// Distance from `viewer` to `other` in rough km, or null if either has no location.
const distanceKm = (viewer, other) => {
  const a = pointOf(viewer);
  const b = pointOf(other);
  if (!a || !b) return null;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return roughKm(6371 * 2 * Math.asin(Math.sqrt(h)));
};

// Swap each row's coordinates for a rough distance from the viewer.
const withDistance = (viewer, rows) =>
  rows.map((row) => {
    const { location_lat, location_lon, ...rest } = row;
    return { ...rest, distance_km: distanceKm(viewer, { location_lat, location_lon }) };
  });

// The viewer's own saved location, to measure from.
const viewerLocation = async (pool, userId) => {
  const rows = await pool.query('SELECT location_lat, location_lon FROM users WHERE id = ?', [userId]);
  return rows[0] || null;
};

module.exports = { distanceKm, withDistance, viewerLocation };
