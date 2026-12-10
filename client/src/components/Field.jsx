import React, { forwardRef, useId } from 'react';

/*
 * A labelled text field. The label is tied to the input, and a hint or an
 * error sits right under it and is announced with it (aria-describedby).
 * Pass `as="textarea"` for multi-line input; other props go to the input.
 */
const Field = forwardRef(({ label, hint, error, as = 'input', className = '', inputClassName = '', ...props }, ref) => {
  const id = useId();
  const hintId = hint && !error ? `${id}-hint` : null;
  const errorId = error ? `${id}-error` : null;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;
  const Control = as;

  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-medium text-gray-300 mb-1.5">
        {label}
      </label>
      <Control
        ref={ref}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`w-full px-4 py-2.5 text-base bg-dark/60 border rounded-lg outline-none text-white placeholder:text-gray-400 transition-colors focus:ring-2 focus:ring-primary focus:border-transparent ${
          error ? 'border-red-400' : 'border-gray-500'
        } ${inputClassName}`}
        {...props}
      />
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-red-300">{error}</p>
      )}
      {hintId && (
        <p id={hintId} className="mt-1.5 text-sm text-gray-400">{hint}</p>
      )}
    </div>
  );
});

Field.displayName = 'Field';

export default Field;
