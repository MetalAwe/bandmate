import React, { useEffect, useRef } from 'react';

/*
 * The match moment, staged like a gig bill: both musicians pasted up side by
 * side under one stage light, billed with their instruments, then what they
 * share. Primary action goes straight to the chat, which offers an audio intro.
 */

const photoFor = (person) =>
  person.profile_picture ||
  `https://ui-avatars.com/api/?name=${encodeURIComponent(person.nickname || person.username)}&background=201c19&color=f5a524&size=256`;

const nameOf = (person) => person.nickname || person.username;

const shared = (a = [], b = []) => a.filter((item) => b.includes(item));

const Billing = ({ person, tilt, side }) => (
  <figure className={`match-billing match-billing--${side} flex flex-col items-center min-w-0 w-32 sm:w-36`}>
    <div
      className="w-full aspect-[4/5] overflow-hidden rounded-lg border-4 border-accent bg-dark-light shadow-[0_18px_40px_-12px_rgba(0,0,0,0.8)]"
      style={{ transform: `rotate(${tilt}deg)` }}
    >
      <img src={photoFor(person)} alt="" className="w-full h-full object-cover" />
    </div>
    <figcaption className="mt-4 text-center min-w-0 w-full">
      <span className="block font-display uppercase text-4xl leading-none text-white truncate">
        {nameOf(person)}
      </span>
      <span className="block mt-1 text-sm font-semibold text-primary truncate">
        {(person.instruments || []).join(' · ') || 'Musician'}
      </span>
    </figcaption>
  </figure>
);

const MatchScreen = ({ me, them, onMessage, onClose }) => {
  const messageButtonRef = useRef(null);
  const dialogRef = useRef(null);

  const genres = shared(me?.genres, them.genres);
  const interests = shared(me?.interests, them.interests);
  const theirName = nameOf(them);

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    messageButtonRef.current?.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      // Keep Tab inside the dialog.
      if (e.key === 'Tab') {
        const focusable = dialogRef.current?.querySelectorAll('button');
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [onClose]);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-title"
      aria-describedby="match-common"
      className="match-screen fixed inset-0 z-50 overflow-y-auto bg-dark"
    >
      {/* The stage light: a warm cone from above, the only decoration here. */}
      <div aria-hidden="true" className="match-light pointer-events-none absolute inset-x-0 top-0 h-[85%]" />

      <div className="relative min-h-full flex flex-col items-center justify-center px-6 py-8 text-center">
        <h2 id="match-title" className="match-headline text-6xl sm:text-7xl text-white">
          You're on the same bill
        </h2>

        <div className="mt-8 flex items-start justify-center gap-3 sm:gap-6">
          <Billing person={me} tilt={-3} side="left" />
          <span aria-hidden="true" className="match-plus font-display text-5xl text-primary self-center -mt-10">
            +
          </span>
          <Billing person={them} tilt={3} side="right" />
        </div>

        <div id="match-common" className="match-common mt-8 w-full max-w-sm space-y-4">
          {genres.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">You both play</p>
              <ul className="flex flex-wrap justify-center gap-2">
                {genres.map((g) => (
                  <li key={g} className="px-3 py-1 rounded-full text-sm font-medium bg-secondary/15 text-secondary border border-secondary/30">
                    {g}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {interests.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">You're both into</p>
              <ul className="flex flex-wrap justify-center gap-2">
                {interests.map((i) => (
                  <li key={i} className="px-3 py-1 rounded-full text-sm font-medium bg-accent/15 text-accent border border-accent/30">
                    {i}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {genres.length === 0 && interests.length === 0 && (
            <p className="text-gray-300">
              No genres in common yet. Ask {theirName} what they'd want to play together.
            </p>
          )}
        </div>

        <div className="match-actions mt-8 w-full max-w-sm sm:max-w-md">
          {/* DOM order keeps "Send" first for focus and Tab; on wider screens
              it sits on the right, with "Keep swiping" beside it. */}
          <div className="flex flex-col sm:flex-row-reverse gap-3">
            <button
              ref={messageButtonRef}
              type="button"
              onClick={onMessage}
              className="flex-1 min-h-12 px-5 py-3 rounded-xl bg-primary text-ink font-bold text-lg hover:bg-primary-hover transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-dark focus-visible:ring-primary"
            >
              Send {theirName} a message
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-12 px-6 py-3 rounded-xl text-gray-300 font-semibold hover:text-white hover:bg-white/5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
            >
              Keep swiping
            </button>
          </div>
          <p className="mt-3 text-sm text-gray-400">Open with a riff: you can send an audio clip first.</p>
        </div>
      </div>
    </div>
  );
};

export default MatchScreen;
