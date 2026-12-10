import React from 'react';

/*
 * Bandmate's drawn icon set: 24px grid, 1.75 stroke, round caps and joins,
 * currentColor. Decorative by default; pass `label` when an icon stands alone.
 */
const paths = {
  // Two beamed notes: music to discover.
  discover: (
    <>
      <path d="M9 17.5V6l10-2v11.5" />
      <path d="M9 9.5l10-2" />
      <circle cx="6.5" cy="17.5" r="2.5" />
      <circle cx="16.5" cy="15.5" r="2.5" />
    </>
  ),
  messages: (
    <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5Z" />
  ),
  matches: (
    <path d="M12 20s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 7.5 2.9C19.5 15.4 12 20 12 20Z" />
  ),
  profile: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
    </>
  ),
  settings: (
    <>
      <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="8" cy="17" r="2" />
    </>
  ),
  // A funnel: narrow down who shows up.
  filter: <path d="M4 5.5h16l-6 7.5v5l-4 1.5v-6.5Z" />,
  logout: (
    <>
      <path d="M14 4h3.5A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5H14" />
      <path d="M10 8l-4 4 4 4M6 12h9" />
    </>
  ),
  back: <path d="M15 5l-7 7 7 7" />,
  attach: (
    <path d="M9 18V6.5a3 3 0 0 1 6 0v9a5 5 0 0 1-10 0V9" />
  ),
  send: (
    <path d="M5 12h12M12 6l6 6-6 6" />
  ),
  // Swipe buttons: pass and like.
  pass: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  like: (
    <path d="M12 20s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 7.5 2.9C19.5 15.4 12 20 12 20Z" />
  ),
};

const Icon = ({ name, label, className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`shrink-0 ${className}`}
    role={label ? 'img' : undefined}
    aria-label={label}
    aria-hidden={label ? undefined : true}
    focusable="false"
  >
    {paths[name]}
  </svg>
);

export default Icon;
