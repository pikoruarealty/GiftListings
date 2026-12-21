'use client';

import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '@/components/AppProvider';
import { LeadSheetModal } from '@/components/LeadSheetModal';
import { SiteVisitModal } from '@/components/SiteVisitModal';

interface AppShellProps {
  children: React.ReactNode;
  className?: string;
}

export function AppShell({ children, className = '' }: AppShellProps) {
  const { toastMessage } = useApp();

  return (
    <div className="min-h-screen bg-surface-container-low lg:bg-surface">
      <div
        className={`max-w-[390px] lg:max-w-none mx-auto min-h-screen bg-surface relative sm:border-x sm:border-outline-variant/80 lg:border-x-0 ${className}`}
      >
        {children}
      </div>

      <LeadSheetModal />
      <SiteVisitModal />

      <AnimatePresence>
        {toastMessage ? (
          <motion.div
            key="global-toast"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.16 }}
            role="status"
            aria-live="polite"
            className="fixed bottom-20 lg:bottom-8 left-1/2 -translate-x-1/2 z-[60] max-w-[358px] lg:max-w-md w-max px-lg py-sm rounded-full bg-on-surface text-surface-container-lowest text-label-md shadow-md"
          >
            {toastMessage}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
