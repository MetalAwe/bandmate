import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { ListSkeleton } from '../components/Skeleton';

const HeartIcon = ({ className }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
  </svg>
);

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.filter((n) => n.type === 'match'));
      setStatus('ready');
    } catch (error) {
      console.error('Error fetching notifications', error);
      // Keep showing what we had; only show the error when there is nothing.
      setStatus((prev) => (prev === 'ready' ? prev : 'error'));
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(fetchNotifications, 0);
    const interval = setInterval(fetchNotifications, 3000);
    return () => { clearTimeout(first); clearInterval(interval); };
  }, [fetchNotifications]);

  // Mark as read in the background; the link itself does the navigating.
  const markRead = (notification) => {
    if (notification.is_read) return;
    setNotifications((list) => list.map((n) => (n.id === notification.id ? { ...n, is_read: 1 } : n)));
    api.put(`/notifications/${notification.id}/read`).catch((error) => console.error('Error marking read', error));
  };

  return (
    <div className="h-full flex flex-col">
      <h2 className="text-4xl mb-4">Matches</h2>

      {status === 'loading' && <ListSkeleton rows={3} />}

      {status === 'error' && (
        <div role="alert" className="p-4 rounded-xl border border-red-400/40 bg-red-500/10 text-red-200">
          <p>Your matches didn't load.</p>
          <button
            type="button"
            onClick={() => { setStatus('loading'); fetchNotifications(); }}
            className="mt-2 min-h-11 px-4 rounded-lg bg-white/10 hover:bg-white/15 text-white font-semibold transition-colors"
          >
            Try again
          </button>
        </div>
      )}

      {status === 'ready' && (
        <ul className="flex-1 overflow-y-auto space-y-3">
          {notifications.map((notification) => (
            <li key={notification.id}>
              <Link
                to={`/messages/${notification.related_id}`}
                onClick={() => markRead(notification)}
                className={`block p-4 rounded-xl border transition-colors hover:bg-white/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  notification.is_read ? 'bg-dark-light border-white/10' : 'bg-dark-light border-primary/50'
                }`}
              >
                <span className="flex items-center gap-4">
                  <span className={`w-12 h-12 shrink-0 rounded-full flex items-center justify-center shadow-lg ${notification.is_read ? 'bg-gray-700 text-gray-300' : 'bg-primary text-ink'}`}>
                    <HeartIcon className="w-6 h-6" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className={`block font-medium text-lg break-words ${notification.is_read ? 'text-gray-300' : 'text-white'}`}>
                      {notification.content}
                    </span>
                    <span className="block text-xs text-gray-400">
                      {new Date(notification.created_at).toLocaleDateString()} · Open chat
                    </span>
                  </span>
                  {!notification.is_read && (
                    <span className="text-xs font-semibold uppercase tracking-wider text-primary">New</span>
                  )}
                </span>
              </Link>
            </li>
          ))}
          {notifications.length === 0 && (
            <li className="flex flex-col items-center justify-center h-64 text-gray-400 text-center">
              <HeartIcon className="w-24 h-24 mb-4 text-primary opacity-20" />
              <p className="text-xl">No matches yet</p>
              <Link to="/" className="mt-2 inline-flex items-center min-h-11 px-3 text-primary hover:underline">
                Go find your bandmates
              </Link>
            </li>
          )}
        </ul>
      )}
    </div>
  );
};

export default Notifications;
