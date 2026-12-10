// Dates for chat: day separators inside a conversation and a short stamp
// for the conversation list. Uses the reader's own locale and time zone.

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const daysAgo = (date, now = new Date()) => Math.round((startOfDay(now) - startOfDay(date)) / 86400000);

export const dayKey = (iso) => startOfDay(new Date(iso)).getTime();

export const timeOf = (iso) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

// "Today", "Yesterday", "Monday", "8 December", "8 December 2025"
export const dayLabel = (iso, now = new Date()) => {
  const date = new Date(iso);
  const ago = daysAgo(date, now);
  if (ago === 0) return 'Today';
  if (ago === 1) return 'Yesterday';
  if (ago > 1 && ago < 7) return date.toLocaleDateString([], { weekday: 'long' });
  const sameYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString([], sameYear ? { day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long', year: 'numeric' });
};

// Conversation list: "14:05", "Yesterday", "Mon", "8 Dec", "8 Dec 2025"
export const listStamp = (iso, now = new Date()) => {
  if (!iso) return '';
  const date = new Date(iso);
  const ago = daysAgo(date, now);
  if (ago === 0) return timeOf(iso);
  if (ago === 1) return 'Yesterday';
  if (ago > 1 && ago < 7) return date.toLocaleDateString([], { weekday: 'short' });
  const sameYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString([], sameYear ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
};

// Full date and time, for hover titles.
export const fullStamp = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'full', timeStyle: 'short' });
