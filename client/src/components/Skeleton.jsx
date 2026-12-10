import React from 'react';

/*
 * Loading placeholders shaped like the content they stand in for, so the
 * page doesn't jump when it arrives. They pulse only when motion is allowed,
 * and announce "Loading" once instead of reading out empty shapes.
 */
const Bone = ({ className = '' }) => (
  <span className={`block bg-white/[0.07] motion-safe:animate-pulse ${className}`} />
);

const Loading = ({ label, children, className = '' }) => (
  <div role="status" aria-live="polite" className={className}>
    <span className="sr-only">{label}</span>
    <div aria-hidden="true">{children}</div>
  </div>
);

// Rows with an avatar and two lines: conversations, matches.
export const ListSkeleton = ({ rows = 4, label = 'Loading…' }) => (
  <Loading label={label} className="space-y-3">
    {Array.from({ length: rows }, (_, i) => (
      <div key={i} className="flex items-center gap-4 p-4 rounded-xl border border-white/5 bg-dark-light">
        <Bone className="w-12 h-12 rounded-full shrink-0" />
        <div className="flex-1 space-y-2">
          <Bone className={`h-4 rounded ${i % 2 ? 'w-1/2' : 'w-2/3'}`} />
          <Bone className="h-3 w-1/3 rounded" />
        </div>
      </div>
    ))}
  </Loading>
);

// The shape of a profile card in the swipe deck.
export const CardSkeleton = ({ label = 'Loading musicians…' }) => (
  <Loading label={label} className="w-full max-w-sm h-full">
    <div className="h-full rounded-3xl border border-white/10 bg-dark-light overflow-hidden flex flex-col">
      <Bone className="h-3/5 shrink-0" />
      <div className="p-6 space-y-3">
        <Bone className="h-8 w-1/2 rounded" />
        <Bone className="h-3 w-full rounded" />
        <Bone className="h-3 w-4/5 rounded" />
        <div className="flex gap-2 pt-2">
          <Bone className="h-6 w-16 rounded-full" />
          <Bone className="h-6 w-20 rounded-full" />
        </div>
      </div>
    </div>
  </Loading>
);

// A few alternating bubbles: a chat that's still loading.
export const ChatSkeleton = ({ label = 'Loading messages…' }) => (
  <Loading label={label} className="space-y-4">
    {['w-2/3', 'w-1/2 ml-auto', 'w-3/5', 'w-2/5 ml-auto'].map((w, i) => (
      <Bone key={i} className={`h-12 rounded-2xl ${w}`} />
    ))}
  </Loading>
);

// The full-screen placeholder while the app checks who's signed in.
export const AppSkeleton = () => (
  <Loading label="Loading Bandmate…" className="min-h-dvh flex items-center justify-center bg-dark">
    <span className="font-display uppercase text-5xl tracking-wide text-primary motion-safe:animate-pulse">Bandmate</span>
  </Loading>
);
