'use client';

import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

interface BackToTopButtonProps {
  aboveTabBar?: boolean;
}

export function BackToTopButton({ aboveTabBar = true }: BackToTopButtonProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 300);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`fixed left-1/2 -translate-x-1/2 w-full max-w-[390px] lg:max-w-[1280px] pointer-events-none z-30 flex justify-end pr-4 lg:pr-8 ${
        aboveTabBar ? 'bottom-20 lg:bottom-8' : 'bottom-6 lg:bottom-8'
      }`}
    >
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Back to top"
        className="pointer-events-auto w-11 h-11 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface shadow-sm inline-flex items-center justify-center hover:border-primary"
      >
        <ArrowUp className="w-5 h-5" aria-hidden="true" />
      </button>
    </div>
  );
}
