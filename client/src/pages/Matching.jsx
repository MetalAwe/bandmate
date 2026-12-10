import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import toast from 'react-hot-toast';
import ProfileCard from '../components/ProfileCard';
import MatchScreen from '../components/MatchScreen';
import SwipeCard from '../components/SwipeCard';
import { useAuth } from '../context/AuthContext';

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
  const [showPreferences, setShowPreferences] = useState(true);
  const [preferences, setPreferences] = useState({
    instruments: [],
    genres: []
  });

  const availableInstruments = ['Guitar', 'Bass', 'Drums', 'Vocals', 'Piano', 'Keys', 'Saxophone', 'Trumpet'];
  const availableGenres = ['Rock', 'Jazz', 'Blues', 'Funk', 'Metal', 'Pop', 'Indie', 'Folk'];

  useEffect(() => {
    if (!showPreferences) {
      fetchProfiles();
    }
  }, [showPreferences]);

  const fetchProfiles = async () => {
    try {
      setLoading(true);
      const res = await api.get('/users/discover');
      let filteredProfiles = res.data;

      // Apply client-side filtering based on preferences
      if (preferences.instruments.length > 0) {
        filteredProfiles = filteredProfiles.filter(p => 
          p.instruments && p.instruments.some(i => preferences.instruments.includes(i))
        );
      }
      if (preferences.genres.length > 0) {
        filteredProfiles = filteredProfiles.filter(p => 
          p.genres && p.genres.some(g => preferences.genres.includes(g))
        );
      }

      setProfiles(filteredProfiles);
    } catch (error) {
      console.error('Error fetching profiles:', error);
      toast.error('Failed to load profiles');
    } finally {
      setLoading(false);
    }
  };

  const handleSwipe = async (action) => {
    if (currentIndex >= profiles.length) return;

    const currentProfile = profiles[currentIndex];
    try {
      const res = await api.post('/matches/swipe', {
        likee_id: currentProfile.id,
        action
      });
      
      // Log Analytics
      api.logEvent('swipe', { likee_id: currentProfile.id, action });
      
      if (res.data.isMatch) {
        setMatch(currentProfile);
      }

      setCurrentIndex(prev => prev + 1);
      return true;
    } catch (error) {
      console.error('Error swiping', error);
      toast.error('Failed to swipe');
      return false;
    }
  };

  // Every swipe path (drag, buttons, arrow keys) comes through here:
  // animate the card off, then record the swipe; bring it back on failure.
  const commitSwipe = async (action) => {
    if (busyRef.current || currentIndex >= profiles.length) return;
    busyRef.current = true;
    setBusy(true);
    const profile = profiles[currentIndex];
    const name = profile.nickname || profile.username;
    try {
      await cardRef.current?.fling(action);
      const ok = await handleSwipe(action);
      if (ok) {
        setAnnouncement(action === 'like' ? `Liked ${name}` : `Passed on ${name}`);
      } else {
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

  if (showPreferences) {
    return (
      <div className="h-[calc(100vh-64px)] flex items-center justify-center p-4">
        <div className="bg-dark-light p-8 rounded-3xl max-w-md w-full border border-white/10 shadow-2xl">
          <h2 className="text-4xl text-white mb-6 text-center">What are you looking for?</h2>
          
          <div className="mb-6">
            <h3 className="text-gray-400 text-sm font-semibold mb-3 uppercase tracking-wider">Instruments</h3>
            <div className="flex flex-wrap gap-2">
              {availableInstruments.map(inst => (
                <button
                  key={inst}
                  onClick={() => togglePreference('instruments', inst)}
                  className={`inline-flex items-center min-h-11 px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                    preferences.instruments.includes(inst)
                      ? 'bg-primary text-ink border border-primary'
                      : 'bg-dark border border-gray-700 text-gray-400 hover:border-gray-500'
                  }`}
                >
                  {inst}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-8">
            <h3 className="text-gray-400 text-sm font-semibold mb-3 uppercase tracking-wider">Genres</h3>
            <div className="flex flex-wrap gap-2">
              {availableGenres.map(genre => (
                <button
                  key={genre}
                  onClick={() => togglePreference('genres', genre)}
                  className={`inline-flex items-center min-h-11 px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                    preferences.genres.includes(genre)
                      ? 'bg-secondary text-ink border border-secondary'
                      : 'bg-dark border border-gray-700 text-gray-400 hover:border-gray-500'
                  }`}
                >
                  {genre}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => setShowPreferences(false)}
            className="w-full py-3 bg-primary text-ink hover:bg-primary-hover rounded-xl font-bold text-lg transition-colors shadow-lg"
          >
            Start Matching
          </button>
        </div>
      </div>
    );
  }

  if (loading) return <div className="flex justify-center items-center h-full text-white">Loading...</div>;

  if (currentIndex >= profiles.length) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-6">
        {matchScreen}
        <p className="sr-only" aria-live="polite">{announcement}</p>
        <div className="text-6xl mb-4">🎵</div>
        <h2 className="text-4xl text-white mb-2">No more profiles!</h2>
        <p className="text-gray-400 mb-6">Check back later for more musicians.</p>
        <button 
          onClick={() => {
            setCurrentIndex(0);
            setShowPreferences(true);
          }}
          className="px-6 py-2 bg-dark-light border border-gray-700 rounded-lg text-white hover:bg-dark-light/80"
        >
          Update Preferences
        </button>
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
          disabled={busy}
          aria-label={`Pass on ${currentProfile.nickname || currentProfile.username}`}
          aria-keyshortcuts="ArrowLeft"
          className="w-16 h-16 rounded-full bg-dark-light border-2 border-gray-500 text-gray-300 text-3xl flex items-center justify-center hover:bg-gray-700 hover:text-white active:scale-95 transition-[color,background-color,transform] duration-150 shadow-lg disabled:opacity-60"
        >
          <span aria-hidden="true">✕</span>
        </button>
        <button
          type="button"
          onClick={() => commitSwipe('like')}
          disabled={busy}
          aria-label={`Like ${currentProfile.nickname || currentProfile.username}`}
          aria-keyshortcuts="ArrowRight"
          className="w-16 h-16 rounded-full bg-dark-light border-2 border-primary text-primary text-3xl flex items-center justify-center hover:bg-primary hover:text-ink active:scale-95 transition-[color,background-color,transform] duration-150 shadow-lg disabled:opacity-60"
        >
          <span aria-hidden="true">♥</span>
        </button>
      </div>

      <p className="mt-3 shrink-0 text-sm text-gray-400 hidden [@media(pointer:fine)]:block">
        Drag the card, or press <kbd className="font-sans font-semibold text-gray-200">←</kbd> to pass and <kbd className="font-sans font-semibold text-gray-200">→</kbd> to like
      </p>
      <p className="mt-3 shrink-0 text-sm text-gray-400 hidden [@media(pointer:coarse)]:block">
        Swipe the card right to like, left to pass
      </p>
    </div>
  );
};

export default Matching;
