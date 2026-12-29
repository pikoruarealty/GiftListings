'use client';

/**
 * Speaking a question instead of typing it, with the browser's own speech recognition: nothing
 * passes through our server, though the browser may send the audio to its maker. Where a browser
 * has none (Firefox), `supported` is false and no button shows.
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { Language } from '@/lib/config/consent';

/** The part of the browser's API used here; TypeScript's library does not have it. */
interface Recognition {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

const HEARS: Record<Language, string> = { en: 'en-IN', hi: 'hi-IN', gu: 'gu-IN' };

const recogniser = (): (new () => Recognition) | undefined => {
  const w = window as unknown as Record<string, (new () => Recognition) | undefined>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

const never = () => () => {};

export function useDictation(language: Language, onHeard: (text: string) => void) {
  const supported = useSyncExternalStore(
    never,
    () => !!recogniser(),
    () => false,
  );
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const current = useRef<Recognition | null>(null);

  /** Lets go of the microphone, ignoring anything still on its way. */
  const cancel = useCallback(() => {
    const recognition = current.current;
    current.current = null;
    if (recognition) {
      recognition.onresult = recognition.onerror = recognition.onend = null;
      recognition.abort();
    }
    setListening(false);
  }, []);
  useEffect(() => cancel, [cancel]);

  /** `before` is what is already in the box: speech is added after it. */
  const start = (before: string) => {
    const Recogniser = recogniser();
    if (!Recogniser) return;
    cancel();
    setProblem(null);
    const recognition = new Recogniser();
    recognition.lang = HEARS[language];
    // Words show as they are heard, and listening ends at a pause.
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      const heard = Array.from(event.results, (result) => result[0]?.transcript ?? '').join('');
      onHeard([before.trim(), heard.trim()].filter(Boolean).join(' '));
    };
    recognition.onerror = ({ error }) => {
      // Saying nothing, or stopping, is not a fault.
      if (error === 'no-speech' || error === 'aborted') return;
      setProblem(
        error === 'not-allowed' || error === 'service-not-allowed'
          ? 'The microphone is blocked. Allow it in your browser settings.'
          : 'Could not hear that. Please try again, or type.',
      );
    };
    recognition.onend = () => {
      current.current = null;
      setListening(false);
    };
    current.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      cancel();
      setProblem('Could not hear that. Please try again, or type.');
    }
  };

  const stop = () => current.current?.stop();

  return { supported, listening, problem, start, stop, cancel };
}
