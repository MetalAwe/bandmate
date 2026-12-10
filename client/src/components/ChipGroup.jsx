import React, { useId } from 'react';

const TONES = {
  primary: 'bg-primary text-ink border-primary',
  secondary: 'bg-secondary text-ink border-secondary',
  accent: 'bg-accent text-ink border-accent',
};

/*
 * A set of toggle chips under one legend. Each chip is a real button with
 * aria-pressed; when `max` is reached the rest stay focusable but say why
 * they can't be picked, rather than silently ignoring the tap.
 */
const ChipGroup = ({ legend, options, selected, onToggle, tone = 'primary', max, error, className = '' }) => {
  const id = useId();
  const full = max != null && selected.length >= max;
  const countId = `${id}-count`;
  const errorId = `${id}-error`;
  const describedBy = [max != null ? countId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined;

  return (
    <fieldset className={className} aria-describedby={describedBy} aria-invalid={error ? true : undefined}>
      <legend className="w-full flex items-baseline justify-between gap-3 mb-3">
        <span className="text-sm font-semibold uppercase tracking-wider text-gray-400">{legend}</span>
        {max != null && (
          <span id={countId} className={`text-xs tabular-nums ${full ? 'text-primary' : 'text-gray-400'}`}>
            {selected.length} of {max}{full ? ', the most you can pick' : ''}
          </span>
        )}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const on = selected.includes(option);
          const blocked = full && !on;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={on}
              aria-disabled={blocked || undefined}
              onClick={() => { if (!blocked) onToggle(option); }}
              className={`inline-flex items-center min-h-11 px-4 py-1.5 rounded-full border text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-dark-light ${
                on
                  ? TONES[tone]
                  : blocked
                    ? 'bg-dark border-gray-800 text-gray-500 cursor-not-allowed'
                    : 'bg-dark border-gray-700 text-gray-300 hover:border-gray-500 hover:text-white'
              }`}
            >
              {option}
            </button>
          );
        })}
      </div>
      {error && (
        <p id={errorId} className="mt-2 text-sm text-red-300">{error}</p>
      )}
    </fieldset>
  );
};

export default ChipGroup;
