import React from 'react';
import Avatar from './Avatar';
import { toList } from '../lib/taxonomy';

const TagList = ({ title, items, tone }) => {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">{title}</h3>
      <ul className="flex flex-wrap gap-2">
        {items.map((item) => (
          <li key={item} className={`max-w-full px-3 py-1 rounded-full text-xs font-medium border break-words ${tone}`}>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
};

// heightClass lets a parent size the card (the swipe deck fits it to the screen).
const ProfileCard = ({ user, isPreview = false, heightClass, distance }) => {
  if (!user) return null;

  const name = user.nickname || user.username || 'Unnamed musician';
  const age = Number(user.age) > 0 ? Number(user.age) : null;
  const bio = (user.bio || '').trim();
  const instruments = toList(user.instruments);
  const genres = toList(user.genres);
  const interests = toList(user.interests);
  const hasDetails = bio || instruments.length || genres.length || interests.length;

  return (
    <article
      aria-label={age ? `${name}, ${age}` : name}
      className={`relative w-full max-w-sm mx-auto bg-dark-light rounded-3xl overflow-hidden shadow-2xl border border-white/10 flex flex-col ${heightClass || (isPreview ? 'h-[600px]' : '')}`}
    >
      {/* Photo, with the name billed over it */}
      <div className="h-3/5 shrink-0 relative">
        <Avatar
          src={user.profile_picture}
          name={name}
          alt={`Photo of ${name}`}
          className="w-full h-full"
          textClass="text-8xl"
        />
        <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-dark via-dark/70 to-transparent">
          <h2 className="text-5xl text-white mb-1 line-clamp-3 [overflow-wrap:anywhere]">
            {name}
            {age && <span className="text-2xl font-normal opacity-80">, {age}</span>}
          </h2>
          {user.nickname && user.username && <p className="text-sm text-gray-300 truncate">@{user.username}</p>}
          {/* What they play, at a glance; the bio is read once, below */}
          {(instruments.length > 0 || distance) && (
            <p className="mt-1 text-lg font-semibold truncate">
              {instruments.length > 0 && <span className="text-primary">{instruments.join(' · ')}</span>}
              {instruments.length > 0 && distance && <span aria-hidden="true" className="text-gray-400"> · </span>}
              {distance && <span className="text-gray-200 font-medium">{distance}</span>}
            </p>
          )}
        </div>
      </div>

      {/* Details */}
      <div className="p-6 space-y-4 flex-1 min-h-0 overflow-y-auto">
        {bio && (
          <p className="text-gray-300 text-sm leading-relaxed break-words whitespace-pre-line">{bio}</p>
        )}
        <TagList title="Instruments" items={instruments} tone="bg-primary/20 text-primary border-primary/20" />
        <TagList title="Genres" items={genres} tone="bg-secondary/20 text-secondary border-secondary/20" />
        <TagList title="Interests" items={interests} tone="bg-accent/20 text-accent border-accent/20" />
        {!hasDetails && (
          <p className="text-sm text-gray-400">{name} hasn't added instruments, genres or a bio yet.</p>
        )}
      </div>
    </article>
  );
};

export default ProfileCard;
