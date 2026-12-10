import React, { useState } from 'react';

/*
 * A profile photo, or the person's initials on a stage-light colour when
 * there is no photo (or it fails to load). Nothing is sent to a third party.
 */
const SWATCHES = [
  'bg-primary text-ink',
  'bg-secondary text-ink',
  'bg-accent text-ink',
  'bg-[#c8553d] text-white',
  'bg-[#6b5b95] text-white',
  'bg-[#3d7a5a] text-white',
];

const initialsOf = (name = '') => {
  const words = name.replace(/[_.-]+/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const letters = words.length === 1 ? [...words[0]].slice(0, 2) : [[...words[0]][0], [...words[1]][0]];
  return letters.join('').toUpperCase();
};

const swatchFor = (name = '') => {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  return SWATCHES[hash % SWATCHES.length];
};

const Avatar = ({ src, name, className = 'w-10 h-10 rounded-full', textClass = 'text-sm', alt = '' }) => {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        onError={() => setFailed(true)}
        className={`object-cover shrink-0 ${className}`}
      />
    );
  }

  return (
    <span
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      className={`shrink-0 flex items-center justify-center font-display leading-none select-none ${swatchFor(name)} ${textClass} ${className}`}
    >
      {initialsOf(name)}
    </span>
  );
};

export default Avatar;
