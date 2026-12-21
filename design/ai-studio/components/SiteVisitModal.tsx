'use client';

import React, { useState } from 'react';
import { X, CheckCircle2, MessageCircle } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '@/components/AppProvider';
import type { Project } from '@/lib/data';

const VISIT_DATES = [
  'Today, 20 Dec',
  'Mon, 21 Dec',
  'Tue, 22 Dec',
  'Wed, 23 Dec',
  'Thu, 24 Dec',
  'Fri, 25 Dec',
  'Sat, 26 Dec',
];

const VISIT_SLOTS = ['10:00 AM', '11:30 AM', '02:30 PM', '04:30 PM', '06:00 PM'];

interface SiteVisitFormContentProps {
  project: Project;
  onClose?: () => void;
  embedded?: boolean;
}

export function SiteVisitFormContent({
  project,
  onClose,
  embedded = false,
}: SiteVisitFormContentProps) {
  const { addEnquiry, showToast } = useApp();
  const [selectedDate, setSelectedDate] = useState(VISIT_DATES[0]);
  const [selectedSlot, setSelectedSlot] = useState(VISIT_SLOTS[0]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [booked, setBooked] = useState(false);

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '');
    if (name.trim().length < 2) {
      setError('Enter your full name');
      return;
    }
    if (digits.length !== 10) {
      setError('Enter a valid 10-digit mobile number');
      return;
    }
    setError(null);
    addEnquiry({
      id: `SV-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      projectSlug: project.slug,
      projectName: project.name,
      dateLabel: selectedDate,
      kind: 'visit',
      tags: ['Site visit booked'],
      detail: `${project.block}, ${project.zoneLabel} · ${selectedSlot}`,
    });
    setBooked(true);
    showToast('Site visit booked');
  };

  return (
    <div className={embedded ? 'flex flex-col gap-md' : 'flex flex-col gap-md p-lg'}>
      <div className="flex items-center justify-between gap-sm">
        <h2 className="text-headline-md text-on-surface">
          {booked ? 'Site visit booked' : 'Schedule site visit'}
        </h2>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close site visit sheet"
            className="w-9 h-9 rounded-full bg-surface-container-low text-on-surface inline-flex items-center justify-center shrink-0"
          >
            <X className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {!booked ? (
        <form onSubmit={handleConfirm} noValidate className="flex flex-col gap-md">
          <p className="text-body-sm text-on-surface-variant">
            {project.name} · {project.block}, {project.zoneLabel}
          </p>

          <div className="flex flex-col gap-xs">
            <p className="text-title-sm font-bold text-on-surface">Select date</p>
            <div className="flex items-center gap-sm overflow-x-auto no-scrollbar">
              {VISIT_DATES.map((d) => {
                const active = selectedDate === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSelectedDate(d)}
                    className={`shrink-0 min-h-[36px] px-md rounded-full text-label-md tabular-nums border ${
                      active
                        ? 'bg-primary-tint text-primary border-primary'
                        : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-xs">
            <p className="text-title-sm font-bold text-on-surface">Select time slot</p>
            <div className="flex flex-wrap gap-sm">
              {VISIT_SLOTS.map((slot) => {
                const active = selectedSlot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSelectedSlot(slot)}
                    className={`min-h-[36px] px-md rounded-full text-label-md tabular-nums border ${
                      active
                        ? 'bg-primary-tint text-primary border-primary'
                        : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant'
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-md">
            <div className="relative pt-2 border-b border-outline-variant focus-within:border-primary">
              <label htmlFor="visit-name" className="block text-label-sm text-on-surface-variant">
                Full name
              </label>
              <input
                id="visit-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                className="w-full border-0 px-0 py-1.5 bg-transparent text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-0"
              />
            </div>
            <div className="relative pt-2 border-b border-outline-variant focus-within:border-primary">
              <label htmlFor="visit-phone" className="block text-label-sm text-on-surface-variant">
                Phone number
              </label>
              <div className="flex items-center gap-xs">
                <span className="text-body-md text-on-surface tabular-nums shrink-0">+91</span>
                <input
                  id="visit-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="98250 11410"
                  className="w-full border-0 px-0 py-1.5 bg-transparent text-body-md text-on-surface tabular-nums placeholder:text-outline focus:outline-none focus:ring-0"
                />
              </div>
            </div>
            {error ? <p className="text-label-sm text-error">{error}</p> : null}
          </div>

          <div className="flex flex-col gap-sm">
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-lg bg-primary text-on-primary text-label-lg"
            >
              Confirm site visit
            </button>
            <button
              type="button"
              onClick={() => showToast(`WhatsApp chat opened with ${project.advisorName}`)}
              className="w-full min-h-[44px] rounded-lg border border-success text-success text-label-lg inline-flex items-center justify-center gap-xs"
            >
              <MessageCircle className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>Chat on WhatsApp</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-md">
          <div className="flex items-center gap-sm">
            <span className="w-10 h-10 rounded-full bg-success-container text-on-success-container inline-flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-[22px] h-[22px]" aria-hidden="true" />
            </span>
            <div>
              <p className="text-title-lg text-on-surface">Confirmed</p>
              <p className="text-body-sm text-on-surface-variant tabular-nums">
                {selectedDate} · {selectedSlot}
              </p>
            </div>
          </div>

          <div className="rounded-lg bg-primary-tint border border-outline-variant p-md flex flex-col gap-xs">
            <p className="text-title-sm font-bold text-on-surface">{project.name}</p>
            <p className="text-body-sm text-on-surface-variant">
              {project.block}, {project.zoneLabel}, GIFT City, Gandhinagar
            </p>
            <p className="text-body-sm text-on-surface-variant tabular-nums">
              Advisor: {project.advisorName} · {project.advisorPhoneMasked}
            </p>
          </div>

          <button
            type="button"
            onClick={() => showToast(`WhatsApp chat opened with ${project.advisorName}`)}
            className="w-full min-h-[44px] rounded-lg border border-success text-success text-label-lg inline-flex items-center justify-center gap-xs"
          >
            <MessageCircle className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>Chat on WhatsApp</span>
          </button>
        </div>
      )}
    </div>
  );
}

export function SiteVisitModal() {
  const { siteVisitSheet, closeSiteVisitSheet } = useApp();

  return (
    <AnimatePresence>
      {siteVisitSheet ? (
        <motion.div
          key="visit-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={closeSiteVisitSheet}
          className="fixed inset-0 z-50 bg-scrim/50 flex items-end lg:items-center justify-center lg:p-6"
        >
          <motion.div
            key="visit-panel"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[390px] lg:max-w-[460px] max-h-[90vh] overflow-y-auto rounded-t-2xl lg:rounded-2xl bg-surface-container-lowest border-t lg:border border-outline-variant"
          >
            <SiteVisitFormContent
              project={siteVisitSheet.project}
              onClose={closeSiteVisitSheet}
            />
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
