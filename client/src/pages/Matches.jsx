import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import Avatar from '../components/Avatar';
import Icon from '../components/Icon';
import { ListSkeleton } from '../components/Skeleton';
import { toList } from '../lib/taxonomy';
import { useUnread } from '../lib/unread';

// Everyone you've matched with. New matches come first and are marked.
const Matches = () => {
  const [people, setPeople] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const { matches: newMatches, messages: unreadFrom, markRead } = useUnread();

  const fetchMatches = useCallback(async () => {
    try {
      const res = await api.get('/messages/conversations');
      setPeople(res.data);
      setStatus('ready');
    } catch (error) {
      console.error('Error fetching matches', error);
      setStatus((prev) => (prev === 'ready' ? prev : 'error'));
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(fetchMatches, 0);
    const interval = setInterval(fetchMatches, 5000);
    return () => { clearTimeout(first); clearInterval(interval); };
  }, [fetchMatches]);

  const isNew = (person) => newMatches.includes(Number(person.id));
  const sorted = [...people].sort((a, b) => Number(isNew(b)) - Number(isNew(a)));
  const newCount = people.filter(isNew).length;

  return (
    <div className="h-full flex flex-col max-w-3xl">
      <div className="mb-4">
        <h2 className="text-4xl">Matches</h2>
        {status === 'ready' && people.length > 0 && (
          <p className="text-sm text-gray-400">
            {people.length === 1 ? '1 musician liked you back' : `${people.length} musicians liked you back`}
            {newCount > 0 && <span className="text-primary font-semibold"> · {newCount} new</span>}
          </p>
        )}
      </div>

      {status === 'loading' && <ListSkeleton rows={3} label="Loading your matches…" />}

      {status === 'error' && (
        <div role="alert" className="p-4 rounded-xl border border-red-400/40 bg-red-500/10 text-red-200">
          <p>Your matches didn't load.</p>
          <button
            type="button"
            onClick={() => { setStatus('loading'); fetchMatches(); }}
            className="mt-2 min-h-11 px-4 rounded-lg bg-white/10 hover:bg-white/15 text-white font-semibold transition-colors"
          >
            Try again
          </button>
        </div>
      )}

      {status === 'ready' && people.length > 0 && (
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4">
          {sorted.map((person) => {
            const name = person.nickname || person.username;
            const instruments = toList(person.instruments);
            const fresh = isNew(person);
            const unreadChat = unreadFrom.includes(Number(person.id));
            return (
              <li key={person.id}>
                <Link
                  to={`/messages/${person.id}`}
                  onClick={() => fresh && markRead('match', person.id)}
                  className={`flex items-center gap-4 p-4 rounded-xl border bg-dark-light transition-colors hover:bg-white/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${fresh ? 'border-primary/60' : 'border-white/10'}`}
                >
                  <Avatar src={person.profile_picture} name={name} className="w-14 h-14 rounded-full shrink-0" textClass="text-lg" />
                  <span className="flex-1 min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="font-semibold text-white truncate">{name}</span>
                      {fresh && <span className="shrink-0 px-2 py-0.5 rounded-full bg-primary text-ink text-[11px] font-bold uppercase tracking-wider">New</span>}
                    </span>
                    {instruments.length > 0 && <span className="block text-sm text-primary truncate">{instruments.join(' · ')}</span>}
                    <span className={`block text-sm truncate ${unreadChat ? 'text-white font-semibold' : 'text-gray-400'}`}>
                      {person.last_message ? person.last_message : 'Say hello'}
                    </span>
                  </span>
                  <Icon name="messages" className="w-5 h-5 shrink-0 text-gray-400" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {status === 'ready' && people.length === 0 && (
        <div className="flex flex-col items-center justify-center flex-1 min-h-64 text-center text-gray-400">
          <Icon name="matches" className="w-20 h-20 mb-4 text-primary/40" />
          <p className="text-xl text-white">No matches yet</p>
          <p className="mt-1 max-w-xs">When someone you liked likes you back, they show up here.</p>
          <Link to="/" className="mt-3 inline-flex items-center min-h-11 px-3 text-primary font-semibold hover:underline">
            Go find your bandmates
          </Link>
        </div>
      )}
    </div>
  );
};

export default Matches;
