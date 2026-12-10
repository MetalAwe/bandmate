import React, { forwardRef, useImperativeHandle, useRef } from 'react';

/*
 * A draggable profile card. Dragging moves and tilts it, and a LIKE or PASS
 * stamp inks in as it nears the commit distance. Release past that distance
 * (or with a quick flick) commits the swipe; otherwise it springs back.
 * Buttons and arrow keys go through fling(), so every path looks the same.
 *
 * Styles are written straight to the DOM while dragging so a pointer move
 * never re-renders React.
 */

const COMMIT_DISTANCE = 110; // px of travel that commits a swipe
const COMMIT_VELOCITY = 0.5; // px/ms flick speed that commits a shorter drag
const MIN_FLICK_DISTANCE = 30;
const FLICK_WINDOW = 80; // ms; a pause longer than this before release cancels a flick
const START_THRESHOLD = 8; // px before a horizontal drag takes over
const TILT_PER_PX = 0.07;
const MAX_TILT = 14; // deg

const EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)';
const EASE_IN = 'cubic-bezier(0.4, 0, 1, 1)';

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const SwipeCard = forwardRef(({ children, onCommit, disabled = false }, ref) => {
  const cardRef = useRef(null);
  const likeRef = useRef(null);
  const passRef = useRef(null);
  const drag = useRef(null);

  const setTransition = (value) => {
    [cardRef.current, likeRef.current, passRef.current].forEach((el) => {
      if (el) el.style.transition = value;
    });
  };

  // Position the card at dx and ink the matching stamp.
  const paint = (dx, stampStrength) => {
    const card = cardRef.current;
    if (!card) return;
    const tilt = reducedMotion() ? 0 : Math.max(-MAX_TILT, Math.min(MAX_TILT, dx * TILT_PER_PX));
    const x = reducedMotion() ? Math.max(-24, Math.min(24, dx * 0.25)) : dx;
    card.style.transform = `translateX(${x}px) rotate(${tilt}deg)`;
    const strength = stampStrength ?? Math.min(1, Math.abs(dx) / COMMIT_DISTANCE);
    likeRef.current.style.opacity = dx > 0 ? strength : 0;
    passRef.current.style.opacity = dx < 0 ? strength : 0;
  };

  const springBack = () => {
    setTransition(`transform 240ms ${EASE_OUT}, opacity 160ms ease-out`);
    paint(0, 0);
  };

  // Animate the card off in the given direction; resolves when it is gone.
  const fling = (action) =>
    new Promise((resolve) => {
      const card = cardRef.current;
      if (!card) return resolve();
      const sign = action === 'like' ? 1 : -1;

      if (reducedMotion()) {
        // No travel: the stamp shows, then the card fades where it is.
        setTransition('opacity 160ms ease-out');
        (sign > 0 ? likeRef : passRef).current.style.opacity = 1;
        card.style.opacity = '0';
        window.setTimeout(resolve, 180);
        return;
      }

      const distance = window.innerWidth / 2 + card.offsetWidth;
      setTransition(`transform 280ms ${EASE_IN}, opacity 120ms ease-out`);
      paint(sign * distance, 1);
      window.setTimeout(resolve, 280);
    });

  // Bring the card back after a failed swipe.
  const restore = () => {
    if (cardRef.current) cardRef.current.style.opacity = '1';
    springBack();
  };

  useImperativeHandle(ref, () => ({ fling, restore }));

  const onPointerDown = (e) => {
    if (disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastT: performance.now(),
      velocity: 0,
      dx: 0,
      active: false,
    };
  };

  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;

    if (!d.active) {
      if (Math.abs(dx) > START_THRESHOLD && Math.abs(dx) > Math.abs(dy)) {
        d.active = true;
        cardRef.current.setPointerCapture(e.pointerId);
        setTransition('none');
      } else if (Math.abs(dy) > START_THRESHOLD) {
        drag.current = null; // a vertical scroll, not a swipe
      }
      return;
    }

    const now = performance.now();
    const dt = Math.max(1, now - d.lastT);
    d.velocity = (e.clientX - d.lastX) / dt;
    d.lastX = e.clientX;
    d.lastT = now;
    d.dx = dx;
    paint(dx);
  };

  const endDrag = (e) => {
    const d = drag.current;
    drag.current = null;
    if (!d || !d.active || e.pointerId !== d.id) return;

    // A pointer that rested before release is not a flick.
    const velocity = performance.now() - d.lastT > FLICK_WINDOW ? 0 : d.velocity;
    const flicked =
      Math.abs(velocity) > COMMIT_VELOCITY &&
      Math.abs(d.dx) > MIN_FLICK_DISTANCE &&
      Math.sign(velocity) === Math.sign(d.dx);

    if (Math.abs(d.dx) > COMMIT_DISTANCE || flicked) {
      onCommit(d.dx > 0 ? 'like' : 'pass');
    } else {
      springBack();
    }
  };

  return (
    <div className="swipe-card-enter h-full">
      <div
        ref={cardRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDragStart={(e) => e.preventDefault()}
        className={`relative h-full select-none ${disabled ? '' : 'cursor-grab active:cursor-grabbing'}`}
        style={{ touchAction: 'pan-y', willChange: 'transform' }}
      >
        {children}
        <span
          ref={likeRef}
          aria-hidden="true"
          className="swipe-stamp left-6 -rotate-12 text-primary border-primary"
          style={{ opacity: 0 }}
        >
          Like
        </span>
        <span
          ref={passRef}
          aria-hidden="true"
          className="swipe-stamp right-6 rotate-12 text-gray-100 border-gray-100"
          style={{ opacity: 0 }}
        >
          Pass
        </span>
      </div>
    </div>
  );
});

SwipeCard.displayName = 'SwipeCard';

export default SwipeCard;
