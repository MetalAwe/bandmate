import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api';

// Who has something unread for me: the people behind unread "match" and
// "message" notifications. Polled by the app shell, read by any page.

const EMPTY = { matches: [], messages: [] };
const POLL_MS = 5000;

export const UnreadContext = createContext({ ...EMPTY, markRead: () => {} });
export const useUnread = () => useContext(UnreadContext);

const unique = (list) => [...new Set(list)];

export const useUnreadState = () => {
  const [unread, setUnread] = useState(EMPTY);

  const refresh = useCallback(async () => {
    try {
      const res = await api.get('/notifications');
      const open = res.data.filter((n) => !n.is_read);
      setUnread({
        matches: unique(open.filter((n) => n.type === 'match').map((n) => Number(n.related_id))),
        messages: unique(open.filter((n) => n.type === 'message').map((n) => Number(n.related_id))),
      });
    } catch (error) {
      // Badges are a nicety: keep the last known counts.
      console.error('Error fetching notifications', error);
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const interval = setInterval(refresh, POLL_MS);
    return () => { clearTimeout(first); clearInterval(interval); };
  }, [refresh]);

  // type: 'match' | 'message'; id: the other person's user id.
  const markRead = useCallback((type, id) => {
    const key = type === 'match' ? 'matches' : 'messages';
    const personId = Number(id);
    setUnread((prev) => (prev[key].includes(personId) ? { ...prev, [key]: prev[key].filter((x) => x !== personId) } : prev));
    api.put('/notifications/read', { type, related_id: personId }).catch((error) => console.error('Error marking read', error));
  }, []);

  return { ...unread, markRead };
};
