// The server sends a rough `distance_km` for other people (never their
// coordinates). This turns it into the words shown on cards.
export const describeDistance = (km) => {
  if (km == null || !Number.isFinite(Number(km))) return null;
  const value = Number(km);
  if (value < 1) return 'Under 1 km away';
  return `${value} km away`;
};
