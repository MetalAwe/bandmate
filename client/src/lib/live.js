import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import api from '../api';

/*
 * The app's one refresh loop. Every few seconds it asks the server for the
 * conversation list and the unread notifications, and every page reads from
 * here instead of running its own timer.
 *
 * - Pauses while the tab is hidden; refreshes at once when it comes back.
 * - Refreshes at once when the connection returns.
 * - Waits longer after failures (up to a minute) instead of hammering.
 * - Never starts a refresh while the previous one is still running.
 */

const INTERVAL_MS = 4000;
const MAX_BACKOFF_MS = 60000;

const EMPTY_UNREAD = { matches: [], messages: [] };

const unique = (list) => [...new Set(list)];

export const LiveContext = createContext({
  conversations: [],
  conversationsStatus: 'loading',
  unread: EMPTY_UNREAD,
  markRead: () => {},
  refresh: () => {},
});

export const useLive = () => useContext(LiveContext);

// Kept for the pages that only care about badges.
export const useUnread = () => {
  const { unread, markRead } = useLive();
  return { ...unread, markRead };
};

// onNewMessages(people): called with the ids of people who sent something
// new since the last refresh, so the shell can show a toast.
export const useLiveState = ({ onNewMessages } = {}) => {
  const [conversations, setConversations] = useState([]);
  const [conversationsStatus, setConversationsStatus] = useState('loading'); // loading | ready | error
  const [unread, setUnread] = useState(EMPTY_UNREAD);

  const inFlight = useRef(false);
  const failures = useRef(0);
  const timer = useRef(null);
  const lastRun = useRef(0);
  const knownUnread = useRef(null); // message senders seen as unread last time
  const onNewRef = useRef(onNewMessages);
  useEffect(() => { onNewRef.current = onNewMessages; }, [onNewMessages]);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    lastRun.current = Date.now();
    clearTimeout(timer.current);
    try {
      const [convRes, notifRes] = await Promise.all([
        api.get('/messages/conversations'),
        api.get('/notifications'),
      ]);
      setConversations(convRes.data);
      setConversationsStatus('ready');

      const open = notifRes.data.filter((n) => !n.is_read);
      const next = {
        matches: unique(open.filter((n) => n.type === 'match').map((n) => Number(n.related_id))),
        messages: unique(open.filter((n) => n.type === 'message').map((n) => Number(n.related_id))),
      };
      setUnread(next);

      // Who has written since last time (not on the very first load).
      if (knownUnread.current) {
        const fresh = next.messages.filter((id) => !knownUnread.current.includes(id));
        if (fresh.length) onNewRef.current?.(fresh, convRes.data);
      }
      knownUnread.current = next.messages;
      failures.current = 0;
    } catch (error) {
      console.error('Refresh failed', error);
      failures.current += 1;
      setConversationsStatus((prev) => (prev === 'ready' ? prev : 'error'));
    } finally {
      inFlight.current = false;
      schedule();
    }
  // schedule is stable (defined below with useCallback and no deps)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const schedule = useCallback(() => {
    clearTimeout(timer.current);
    if (document.hidden) return; // resumes on visibilitychange
    const wait = Math.min(INTERVAL_MS * 2 ** failures.current, MAX_BACKOFF_MS);
    timer.current = setTimeout(() => refreshRef.current(), wait);
  }, []);

  const refreshRef = useRef(refresh);
  useEffect(() => { refreshRef.current = refresh; }, [refresh]);

  useEffect(() => {
    const wake = () => {
      if (document.hidden) {
        clearTimeout(timer.current);
      } else {
        failures.current = 0;
        // Quick hide-and-show flicker: no need to ask again so soon.
        if (Date.now() - lastRun.current < 1000) schedule();
        else refreshRef.current();
      }
    };
    const first = setTimeout(() => refreshRef.current(), 0);
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('online', wake);
    return () => {
      clearTimeout(first);
      clearTimeout(timer.current);
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('online', wake);
    };
  }, [schedule]);

  // type: 'match' | 'message'; id: the other person's user id.
  const markRead = useCallback((type, id) => {
    const key = type === 'match' ? 'matches' : 'messages';
    const personId = Number(id);
    setUnread((prev) => (prev[key].includes(personId) ? { ...prev, [key]: prev[key].filter((x) => x !== personId) } : prev));
    if (key === 'messages' && knownUnread.current) knownUnread.current = knownUnread.current.filter((x) => x !== personId);
    api.put('/notifications/read', { type, related_id: personId }).catch((error) => console.error('Error marking read', error));
  }, []);

  return { conversations, conversationsStatus, unread, markRead, refresh };
};
