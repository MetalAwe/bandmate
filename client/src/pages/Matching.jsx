import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import api from '../api';
import toast from 'react-hot-toast';
import ProfileCard from '../components/ProfileCard';
import MatchScreen from '../components/MatchScreen';
import SwipeCard from '../components/SwipeCard';
import { INSTRUMENTS, GENRES, toList } from '../lib/taxonomy';
import ChipGroup from '../components/ChipGroup';
import Icon from '../components/Icon';
import { CardSkeleton } from '../components/Skeleton';
import { useAuth } from '../context/AuthContext';

const UNDO_MS = 5000;

const nameOf = (profile) => profile.nickname || profile.username;

const Matching = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [match, setMatch] = useState(null);
  const [busy, setBusy] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const busyRef = useRef(false);
  const cardRef = useRef(null);
  const [profiles, setProfiles] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const routerLocation = useLocation();
  // Fresh from setup: go straight to the deck rather than the filter screen.
  const [showPreferences, setShowPreferences] = useState(() => !routerLocation.state?.fromSetup);
  const [preferences, setPreferences] = useState({
    instruments: [],
    genres: []
  });


  useEffect(() => {
    if (!showPreferences) {
      fetchProfiles();
    }
  }, [showPreferences]);

  const fetchProfiles = async (prefs = preferences) => {
    try {
      setLoading(true);
      setLoadError(false);
      const res = await api.get('/users/discover');
      let filteredProfiles = res.data;

      // Apply client-side filtering based on preferences
      if (prefs.instruments.length > 0) {
        filteredProfiles = filteredProfiles.filter(p => 
          toList(p.instruments).some(i => prefs.instruments.includes(i))
        );
      }
      if (prefs.genres.length > 0) {
        filteredProfiles = filteredProfiles.filter(p => 
          toList(p.genres).some(g => prefs.genres.includes(g))
        );
      }

      setProfiles(filteredProfiles);
      setCurrentIndex(0);
    } catch (error) {
      console.error('Error fetching profiles:', error);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  const postSwipe = async (profile, action) => {
    const res = await api.post('/matches/swipe', { likee_id: profile.id, action });
    api.logEvent('swipe', { likee_id: profile.id, action });
    return res.data;
  };

  // A pass waits UNDO_MS before it is saved, so it can be taken back.
  // Only the latest pass can be undone; a new swipe saves the waiting one.
  const [undo, setUndo] = useState(null); // { profile, index }
  const pendingPassRef = useRef(null); // { profile, timer }

  const savePass = (profile) => {
    postSwipe(profile, 'pass').catch((error) => {
      console.error('Error saving pass', error);
      toast.error(`Your pass on ${nameOf(profile)} wasn't saved. They may show up again.`);
    });
  };

  const flushPendingPass = () => {
    const waiting = pendingPassRef.current;
    if (!waiting) return;
    clearTimeout(waiting.timer);
    pendingPassRef.current = null;
    setUndo(null);
    savePass(waiting.profile);
  };

  // Leaving Discover saves a pass that is still waiting.
  useEffect(() => () => {
    const waiting = pendingPassRef.current;
    if (waiting) {
      clearTimeout(waiting.timer);
      savePass(waiting.profile);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const undoPass = () => {
    const waiting = pendingPassRef.current;
    if (!waiting || !undo) return;
    clearTimeout(waiting.timer);
    pendingPassRef.current = null;
    setCurrentIndex(undo.index);
    setAnnouncement(`${nameOf(undo.profile)} is back`);
    setUndo(null);
  };

  // Every swipe path (drag, buttons, arrow keys) comes through here:
  // animate the card off, then record the swipe; bring it back on failure.
  const commitSwipe = async (action) => {
    if (busyRef.current || currentIndex >= profiles.length) return;
    busyRef.current = true;
    setBusy(true);
    flushPendingPass();
    const index = currentIndex;
    const profile = profiles[index];
    const name = nameOf(profile);
    try {
      await cardRef.current?.fling(action);

      if (action === 'pass') {
        const timer = setTimeout(() => {
          pendingPassRef.current = null;
          setUndo(null);
          savePass(profile);
        }, UNDO_MS);
        pendingPassRef.current = { profile, timer };
        setUndo({ profile, index });
        setCurrentIndex(index + 1);
        setAnnouncement(`Passed on ${name}. Undo is available for 5 seconds.`);
        return;
      }

      try {
        const result = await postSwipe(profile, 'like');
        if (result.isMatch) setMatch(profile);
        setCurrentIndex(index + 1);
        setAnnouncement(`Liked ${name}`);
      } catch (error) {
        console.error('Error swiping', error);
        toast.error(error.response ? `Your like on ${name} didn't go through. Try again.` : "Can't reach Bandmate right now. Check your connection and try again.");
        cardRef.current?.restore();
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const commitRef = useRef(commitSwipe);
  commitRef.current = commitSwipe;

  // Arrow keys: left passes, right likes. Ignored while typing,
  // while the match screen is open, or before the cards are showing.
  useEffect(() => {
    if (showPreferences || loading || match) return;
    const onKeyDown = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        commitRef.current('pass');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        commitRef.current('like');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showPreferences, loading, match]);

  const closeMatch = useCallback(() => setMatch(null), []);

  const messageMatch = useCallback(() => {
    const id = match?.id;
    setMatch(null);
    if (id) navigate(`/messages/${id}`, { state: { fromMatch: true } });
  }, [match, navigate]);

  const matchScreen = match && (
    <MatchScreen me={user} them={match} onMessage={messageMatch} onClose={closeMatch} />
  );

  const togglePreference = (type, value) => {
    setPreferences(prev => {
      const current = prev[type];
      const updated = current.includes(value)
        ? current.filter(item => item !== value)
        : [...current, value];
      return { ...prev, [type]: updated };
    });
  };

  // Undo bar for a held pass: shown on the deck and on the empty state.
  const undoBar = undo && (
    <div className="mt-3 shrink-0 w-full max-w-sm flex items-center gap-3 pl-4 pr-1.5 py-0.5 rounded-xl bg-dark-light border border-white/15 shadow-lg">
      <p className="flex-1 min-w-0 truncate text-sm text-gray-200">Passed on {nameOf(undo.profile)}</p>
      <button
        type="button"
        onClick={undoPass}
        className="min-h-11 px-4 rounded-lg font-bold text-primary hover:bg-white/5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        Undo
      </button>
    </div>
  );

  if (showPreferences) {
    return (
      <div className="min-h-full flex items-center justify-center md:p-4">
        <div className="bg-dark-light p-5 sm:p-8 rounded-3xl max-w-md w-full border border-white/10 shadow-2xl">
          <h2 className="text-4xl text-white mb-2 text-center">What are you looking for?</h2>
          <p className="text-center text-sm text-gray-400 mb-6">Pick none to see everyone.</p>

          <ChipGroup
            className="mb-6"
            legend="Instruments"
            options={INSTRUMENTS}
            selected={preferences.instruments}
            onToggle={(value) => togglePreference('instruments', value)}
          />
          <ChipGroup
            className="mb-8"
            legend="Genres"
            options={GENRES}
            selected={preferences.genres}
            onToggle={(value) => togglePreference('genres', value)}
            tone="secondary"
          />

          <button
            type="button"
            onClick={() => { setLoadError(false); setShowPreferences(false); }}
            className="w-full min-h-12 py-3 bg-primary text-ink hover:bg-primary-hover rounded-xl font-bold text-lg transition-colors shadow-lg"
          >
            Start matching
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center h-full md:py-2">
        <div className="w-full max-w-sm flex-1 min-h-[22rem] max-h-[600px]">
          <CardSkeleton />
        </div>
        <div className="flex gap-6 pt-4 shrink-0" aria-hidden="true">
          <span className="w-16 h-16 rounded-full border-2 border-white/10" />
          <span className="w-16 h-16 rounded-full border-2 border-white/10" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-6" role="alert">
        <h2 className="text-4xl text-white mb-2">Musicians didn't load</h2>
        <p className="text-gray-400 mb-6">Check your connection, then try again.</p>
        <button
          type="button"
          onClick={() => fetchProfiles()}
          className="min-h-12 px-6 py-3 bg-primary text-ink rounded-xl font-bold hover:bg-primary-hover transition-colors"
        >
          Try again
        </button>
      </div>
    );
  }

  if (currentIndex >= profiles.length) {
    const filtered = preferences.instruments.length > 0 || preferences.genres.length > 0;
    // What a fuller profile would still need: the one thing worth doing while you wait.
    const missing = [
      !user?.profile_picture && 'a photo',
      !(user?.bio || '').trim() && 'a bio',
      toList(user?.instruments).length === 0 && 'your instruments',
    ].filter(Boolean);

    const secondary = 'min-h-11 inline-flex items-center justify-center px-4 rounded-lg text-gray-200 font-semibold hover:bg-white/5 transition-colors';

    return (
      <div className="flex flex-col items-center justify-center min-h-full text-center py-6">
        {matchScreen}
        <p className="sr-only" aria-live="polite">{announcement}</p>
        <Icon name="discover" className="w-16 h-16 mb-4 text-primary/60" />
        <h2 className="text-4xl text-white mb-2">
          {filtered ? 'No one else matches your filters' : "That's everyone for now"}
        </h2>
        <p className="text-gray-300 mb-6 max-w-sm">
          {filtered
            ? 'There may be more musicians outside the instruments and genres you picked.'
            : "You've seen every musician on Bandmate right now. New people join all the time."}
        </p>

        <div className="w-full max-w-xs flex flex-col gap-2">
          {filtered ? (
            <button
              type="button"
              onClick={() => {
                flushPendingPass();
                const everyone = { instruments: [], genres: [] };
                setPreferences(everyone);
                fetchProfiles(everyone);
              }}
              className="min-h-12 px-6 py-3 bg-primary text-ink rounded-xl font-bold hover:bg-primary-hover transition-colors"
            >
              Show everyone
            </button>
          ) : (
            <button
              type="button"
              onClick={() => { flushPendingPass(); fetchProfiles(); }}
              className="min-h-12 px-6 py-3 bg-primary text-ink rounded-xl font-bold hover:bg-primary-hover transition-colors"
            >
              Check for new musicians
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              flushPendingPass();
              setCurrentIndex(0);
              setShowPreferences(true);
            }}
            className={secondary}
          >
            Change filters
          </button>
        </div>

        <nav aria-label="While you wait" className="mt-6 flex flex-wrap justify-center gap-x-2 border-t border-white/10 pt-4 w-full max-w-xs">
          <Link to="/notifications" className={secondary}>See your matches</Link>
          <Link to="/messages" className={secondary}>Open messages</Link>
        </nav>

        {missing.length > 0 && (
          <div className="mt-6 w-full max-w-xs rounded-xl border border-white/10 bg-dark-light p-4 text-left">
            <p className="text-sm text-gray-200">
              Your profile has no {missing.length === 1 ? missing[0] : `${missing.slice(0, -1).join(', ')} or ${missing.at(-1)}`} yet. Add {missing.length === 1 ? 'it' : 'them'} so people have more to go on when you appear in their deck.
            </p>
            <Link to="/setup" className="mt-2 min-h-11 inline-flex items-center font-semibold text-primary hover:underline">
              Finish your profile
            </Link>
          </div>
        )}
        {undoBar}
      </div>
    );
  }

  const currentProfile = profiles[currentIndex];

  return (
    <div className="flex flex-col items-center h-full md:py-2">
      {matchScreen}
      <p className="sr-only" aria-live="polite">{announcement}</p>
      {/* The card takes what space is left, so the buttons below never leave the screen */}
      <div className="w-full max-w-sm flex-1 min-h-[22rem] max-h-[600px] flex flex-col justify-center">
        <SwipeCard key={currentProfile.id} ref={cardRef} onCommit={commitSwipe} disabled={busy}>
          <ProfileCard user={currentProfile} isPreview={true} heightClass="h-full" />
        </SwipeCard>
      </div>

      <div className="flex gap-6 pt-4 shrink-0">
        <button
          type="button"
          onClick={() => commitSwipe('pass')}
          aria-disabled={busy || undefined}
          aria-label={`Pass on ${currentProfile.nickname || currentProfile.username}`}
          aria-keyshortcuts="ArrowLeft"
          className="w-16 h-16 rounded-full bg-dark-light border-2 border-gray-500 text-gray-300 text-3xl flex items-center justify-center hover:bg-gray-700 hover:text-white active:scale-95 transition-[color,background-color,transform] duration-150 shadow-lg aria-disabled:opacity-60"
        >
          <span aria-hidden="true">✕</span>
        </button>
        <button
          type="button"
          onClick={() => commitSwipe('like')}
          aria-disabled={busy || undefined}
          aria-label={`Like ${currentProfile.nickname || currentProfile.username}`}
          aria-keyshortcuts="ArrowRight"
          className="w-16 h-16 rounded-full bg-dark-light border-2 border-primary text-primary text-3xl flex items-center justify-center hover:bg-primary hover:text-ink active:scale-95 transition-[color,background-color,transform] duration-150 shadow-lg aria-disabled:opacity-60"
        >
          <span aria-hidden="true">♥</span>
        </button>
      </div>

      {undo ? undoBar : (
        <>
      <p className="mt-3 shrink-0 text-sm text-gray-400 hidden [@media(pointer:fine)]:block">
        Drag the card, or press <kbd className="font-sans font-semibold text-gray-200">←</kbd> to pass and <kbd className="font-sans font-semibold text-gray-200">→</kbd> to like
      </p>
      <p className="mt-3 shrink-0 text-sm text-gray-400 hidden [@media(pointer:coarse)]:block">
        Swipe the card right to like, left to pass
      </p>
        </>
      )}
    </div>
  );
};

export default Matching;
