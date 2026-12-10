// The one list of instruments, genres and interests. Profiles, the Discover
// filters and anything else that offers these choices must read from here,
// so a filter can never offer something no profile can have.

export const INSTRUMENTS = ['Guitar', 'Bass', 'Drums', 'Vocals', 'Piano', 'Keys', 'Violin', 'Saxophone', 'Trumpet'];
export const GENRES = ['Rock', 'Jazz', 'Blues', 'Funk', 'Metal', 'Pop', 'Indie', 'Folk', 'Classical', 'Electronic'];
export const INTERESTS = ['Songwriting', 'Jamming', 'Recording', 'Touring', 'Covers', 'Originals', 'Teaching'];

// How many of each a profile can pick.
export const MAX_PICKS = 5;

// Accepted age range for a profile.
export const AGE_MIN = 18;
export const AGE_MAX = 99;

// Profile lists arrive as arrays or as JSON strings depending on the route.
export const toList = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};
