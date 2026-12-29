'use client';

/**
 * An answer written out a few words at a time, at an uneven pace: one to three words. The answer has already arrived
 * and been checked: only its showing is paced. A screen reader gets the whole of it at once, and
 * reduced motion shows it at once.
 */
import { useEffect, useRef, useState } from 'react';

export function TypedText({
  text,
  onStep,
  onDone,
}: {
  text: string;
  onStep: () => void;
  onDone: () => void;
}) {
  // Each word keeps the space or line break after it.
  const words = text.split(/(?<=\s)/);
  const [count, setCount] = useState(0);
  const callbacks = useRef({ onStep, onDone });
  useEffect(() => {
    callbacks.current = { onStep, onDone };
  });

  useEffect(() => {
    if (count >= words.length) return callbacks.current.onDone();
    callbacks.current.onStep();
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(
      () => setCount((n) => (still ? words.length : n + 1 + Math.floor(Math.random() * 3))),
      // Mostly quick, now and then a short breath.
      still ? 0 : 18 + Math.random() * 45 + (Math.random() < 0.05 ? 120 : 0),
    );
    return () => window.clearTimeout(timer);
  }, [count, words.length]);

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{words.slice(0, count).join('')}</span>
    </>
  );
}
