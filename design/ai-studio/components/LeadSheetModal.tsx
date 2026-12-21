'use client';

import React, { useEffect, useRef, useState } from 'react';
import { X, MessageCircle, CheckCircle2, Download, FileText } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '@/components/AppProvider';
import type { Project } from '@/lib/data';

interface LeadFormContentProps {
  project: Project;
  presetConfig?: string;
  mode?: 'price' | 'brochure' | 'whatsapp';
  onClose?: () => void;
  embedded?: boolean;
}

function downloadTextSummary(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function LeadFormContent({
  project,
  presetConfig,
  mode = 'price',
  onClose,
  embedded = false,
}: LeadFormContentProps) {
  const { addEnquiry, showToast } = useApp();

  const [step, setStep] = useState<'form' | 'otp' | 'success'>('form');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [selectedConfigs, setSelectedConfigs] = useState<string[]>(
    presetConfig ? [presetConfig] : []
  );
  const [consent, setConsent] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const [otp, setOtp] = useState<string[]>(['', '', '', '', '', '']);
  const [resendSec, setResendSec] = useState(28);
  const [refId, setRefId] = useState('GL-2026-4108');
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (step !== 'otp') return;
    if (resendSec <= 0) return;
    const t = window.setTimeout(() => setResendSec((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [step, resendSec]);

  const cleanPhone = phone.replace(/\D/g, '');
  const isNameValid = fullName.trim().length >= 2;
  const isPhoneValid = cleanPhone.length === 10;
  const isConfigValid = selectedConfigs.length > 0;
  const isFormValid = isNameValid && isPhoneValid && isConfigValid && consent;

  const toggleConfig = (label: string) => {
    setSelectedConfigs((prev) =>
      prev.includes(label) ? prev.filter((c) => c !== label) : [...prev, label]
    );
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) {
      setShowErrors(true);
      return;
    }
    setShowErrors(false);
    setResendSec(28);
    setStep('otp');
    window.setTimeout(() => otpRefs.current[0]?.focus(), 80);
  };

  const handleOtpChange = (index: number, val: string) => {
    const digit = val.replace(/\D/g, '').slice(-1);
    setOtp((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
    if (digit && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = () => {
    const code = otp.join('');
    if (code.length < 6) {
      showToast('Enter all 6 digits to verify');
      return;
    }
    const generatedId = `GL-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    setRefId(generatedId);
    addEnquiry({
      id: generatedId,
      projectSlug: project.slug,
      projectName: project.name,
      dateLabel: '20 Dec 2026',
      kind: 'lead',
      tags: mode === 'brochure' ? ['Brochure'] : ['Price sheet', 'Brochure'],
      detail: `${selectedConfigs.join(', ')}`,
    });
    setStep('success');
    showToast('Enquiry sent to project advisor');
  };

  const handleDownloadPriceSheet = () => {
    downloadTextSummary(
      `${project.slug}-price-sheet.txt`,
      [
        `GIFT Listings — Indicative Price Sheet`,
        `Project: ${project.name}`,
        `Location: ${project.block}, ${project.zoneLabel}, GIFT City`,
        `RERA ID: ${project.reraId}`,
        `Price Range: ${project.priceDisplay}`,
        `Base Rate: ${project.rateDisplay}`,
        `Selected Configurations: ${selectedConfigs.join(', ') || project.configSummary}`,
        `Reference ID: ${refId}`,
        `Advisor: ${project.advisorName} (${project.advisorPhoneMasked})`,
      ].join('\n')
    );
    showToast('Price sheet downloaded');
  };

  const handleDownloadBrochure = () => {
    downloadTextSummary(
      `${project.slug}-brochure-summary.txt`,
      [
        `GIFT Listings — Project Brochure Summary`,
        `Project: ${project.name} by ${project.developerName}`,
        `Possession: ${project.possessionDate}`,
        `Area: ${project.projectArea} · ${project.towersCount} · ${project.floorsCount}`,
        `Highlights:`,
        ...project.highlights.map((h) => `- ${h}`),
        `RERA ID: ${project.reraId}`,
      ].join('\n')
    );
    showToast('Brochure summary downloaded');
  };

  const handleWhatsApp = () => {
    addEnquiry({
      id: `WA-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      projectSlug: project.slug,
      projectName: project.name,
      dateLabel: '20 Dec 2026',
      kind: 'lead',
      tags: ['WhatsApp enquiry'],
    });
    showToast(`WhatsApp chat opened with ${project.advisorName}`);
  };

  return (
    <div className={embedded ? 'flex flex-col gap-md' : 'flex flex-col gap-md p-lg'}>
      {/* Header */}
      <div className="flex items-center justify-between gap-sm">
        <h2 className="text-headline-md text-on-surface">
          {step === 'form' && (mode === 'brochure' ? 'Download brochure' : 'Get price details')}
          {step === 'otp' && 'Verify mobile'}
          {step === 'success' && 'Enquiry sent'}
        </h2>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sheet"
            className="w-9 h-9 rounded-full bg-surface-container-low text-on-surface inline-flex items-center justify-center shrink-0"
          >
            <X className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {step === 'form' && (
        <form onSubmit={handleSubmitForm} noValidate className="flex flex-col gap-md">
          {/* Advisor Card */}
          <div className="rounded-lg bg-primary-tint border border-outline-variant p-md flex items-center gap-md">
            <div className="w-11 h-11 rounded-full bg-primary text-on-primary text-title-lg flex items-center justify-center shrink-0">
              {project.advisorMonogram}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-title-lg text-on-surface truncate">{project.advisorName}</p>
              <p className="text-body-sm text-on-surface-variant truncate">
                Project Advisor · {project.advisorPhoneMasked}
              </p>
            </div>
          </div>

          {/* Inputs */}
          <div className="flex flex-col gap-md">
            <div>
              <div
                className={`relative pt-2 border-b ${
                  showErrors && !isNameValid ? 'border-b-2 border-error' : 'border-outline-variant focus-within:border-primary'
                }`}
              >
                <label
                  htmlFor="lead-full-name"
                  className={`block text-label-sm ${
                    showErrors && !isNameValid ? 'text-error' : 'text-on-surface-variant'
                  }`}
                >
                  Full name
                </label>
                <input
                  id="lead-full-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full border-0 px-0 py-1.5 bg-transparent text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-0"
                />
              </div>
              {showErrors && !isNameValid ? (
                <p className="mt-xs text-label-sm text-error">Enter your full name</p>
              ) : null}
            </div>

            <div>
              <div
                className={`relative pt-2 border-b ${
                  showErrors && !isPhoneValid ? 'border-b-2 border-error' : 'border-outline-variant focus-within:border-primary'
                }`}
              >
                <label
                  htmlFor="lead-phone"
                  className={`block text-label-sm ${
                    showErrors && !isPhoneValid ? 'text-error' : 'text-on-surface-variant'
                  }`}
                >
                  Phone number
                </label>
                <div className="flex items-center gap-xs">
                  <span className="text-body-md text-on-surface tabular-nums shrink-0">+91</span>
                  <input
                    id="lead-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="98250 11410"
                    className="w-full border-0 px-0 py-1.5 bg-transparent text-body-md text-on-surface tabular-nums placeholder:text-outline focus:outline-none focus:ring-0"
                  />
                </div>
              </div>
              {showErrors && !isPhoneValid ? (
                <p className="mt-xs text-label-sm text-error">
                  Enter a valid 10-digit mobile number
                </p>
              ) : null}
            </div>

            <div className="relative pt-2 border-b border-outline-variant focus-within:border-primary">
              <label htmlFor="lead-email" className="block text-label-sm text-on-surface-variant">
                Email (optional)
              </label>
              <input
                id="lead-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@domain.com"
                className="w-full border-0 px-0 py-1.5 bg-transparent text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-0"
              />
            </div>
          </div>

          {/* Configuration checkbox cards */}
          <div className="flex flex-col gap-sm">
            <p className="text-title-sm font-bold text-on-surface">
              Select preferred configuration
            </p>
            {project.units.map((unit) => {
              const checked = selectedConfigs.includes(unit.shortLabel);
              return (
                <label
                  key={unit.id}
                  className={`rounded-lg border p-md flex items-center justify-between gap-sm cursor-pointer ${
                    showErrors && !isConfigValid
                      ? 'border-error'
                      : checked
                      ? 'border-primary bg-primary-tint/50'
                      : 'border-outline-variant'
                  }`}
                >
                  <span className="flex items-center gap-sm">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleConfig(unit.shortLabel)}
                      className="w-4 h-4 rounded-sm border-outline accent-primary"
                    />
                    <span className="text-title-sm font-bold text-on-surface">{unit.shortLabel}</span>
                  </span>
                  <span className="text-body-sm text-on-surface-variant tabular-nums">
                    {unit.priceDisplay}
                  </span>
                </label>
              );
            })}
            {showErrors && !isConfigValid ? (
              <p className="text-label-sm text-error">Choose at least one option to proceed</p>
            ) : null}
          </div>

          {/* Consent */}
          <div>
            <label className="flex items-start gap-sm cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded-sm border-outline accent-primary shrink-0"
              />
              <span className="text-body-sm text-on-surface-variant leading-snug">
                I agree to be contacted by the project advisor regarding {project.name}.
              </span>
            </label>
            {showErrors && !consent ? (
              <p className="mt-xs text-label-sm text-error">Please confirm contact consent</p>
            ) : null}
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-sm">
            <button
              type="submit"
              className={`w-full min-h-[44px] rounded-lg text-label-lg ${
                isFormValid
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-high text-on-surface-variant'
              }`}
            >
              {mode === 'brochure' ? 'Verify & download brochure' : 'Get price details'}
            </button>
            <button
              type="button"
              onClick={handleWhatsApp}
              className="w-full min-h-[44px] rounded-lg border border-success text-success text-label-lg inline-flex items-center justify-center gap-xs"
            >
              <MessageCircle className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>Chat on WhatsApp</span>
            </button>
          </div>
        </form>
      )}

      {step === 'otp' && (
        <div className="flex flex-col gap-md">
          <p className="text-body-sm text-on-surface-variant tabular-nums">
            Enter the 6-digit OTP sent to +91 {cleanPhone}
          </p>
          <p className="text-label-sm text-on-surface-variant bg-surface-container-low rounded-lg px-md py-sm">
            Use any 6 digits (for example 482910) to complete verification on this device.
          </p>

          <div className="grid grid-cols-6 gap-sm">
            {otp.map((digit, i) => (
              <input
                key={i}
                ref={(el) => {
                  otpRefs.current[i] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleOtpChange(i, e.target.value)}
                onKeyDown={(e) => handleOtpKeyDown(i, e)}
                aria-label={`OTP digit ${i + 1}`}
                className={`h-12 rounded-lg border text-center text-title-md text-on-surface tabular-nums focus:outline-none focus:ring-1 focus:ring-primary ${
                  digit ? 'border-primary bg-primary-tint/30' : 'border-outline-variant bg-surface-container-lowest'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center justify-between text-body-sm">
            {resendSec > 0 ? (
              <span className="text-on-surface-variant tabular-nums">
                Resend in 00:{String(resendSec).padStart(2, '0')}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setResendSec(28);
                  showToast('New OTP sent');
                }}
                className="text-label-md text-primary underline"
              >
                Resend OTP
              </button>
            )}
            <button
              type="button"
              onClick={() => setStep('form')}
              className="text-label-md text-primary underline"
            >
              Change number
            </button>
          </div>

          <button
            type="button"
            onClick={handleVerifyOtp}
            className="w-full min-h-[44px] rounded-lg bg-primary text-on-primary text-label-lg"
          >
            Verify &amp; submit
          </button>
        </div>
      )}

      {step === 'success' && (
        <div className="flex flex-col gap-md">
          <div className="flex items-center gap-sm">
            <span className="w-10 h-10 rounded-full bg-success-container text-on-success-container inline-flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-[22px] h-[22px]" aria-hidden="true" />
            </span>
            <div>
              <p className="text-title-lg text-on-surface">Request received</p>
              <p className="text-body-sm text-on-surface-variant">
                {project.advisorName} will contact you shortly
              </p>
            </div>
          </div>

          <div className="rounded-lg bg-primary-tint border border-outline-variant p-md flex flex-col gap-xs">
            <p className="text-title-sm font-bold text-on-surface">
              {project.name} · {selectedConfigs.join(', ')}
            </p>
            <p className="text-body-sm text-on-surface-variant tabular-nums">
              Reference ID: {refId}
            </p>
          </div>

          <div className="flex flex-col gap-sm">
            <button
              type="button"
              onClick={handleDownloadPriceSheet}
              className="w-full min-h-[44px] rounded-lg bg-primary text-on-primary text-label-lg inline-flex items-center justify-center gap-xs"
            >
              <Download className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>Download price sheet</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadBrochure}
              className="w-full min-h-[44px] rounded-lg border border-primary text-primary text-label-lg inline-flex items-center justify-center gap-xs"
            >
              <FileText className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>Download brochure</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function LeadSheetModal() {
  const { leadSheet, closeLeadSheet } = useApp();

  return (
    <AnimatePresence>
      {leadSheet ? (
        <motion.div
          key="lead-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={closeLeadSheet}
          className="fixed inset-0 z-50 bg-scrim/50 flex items-end lg:items-center justify-center lg:p-6"
        >
          <motion.div
            key="lead-panel"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[390px] lg:max-w-[460px] max-h-[90vh] overflow-y-auto rounded-t-2xl lg:rounded-2xl bg-surface-container-lowest border-t lg:border border-outline-variant"
          >
            <LeadFormContent
              project={leadSheet.project}
              presetConfig={leadSheet.presetConfig}
              mode={leadSheet.mode}
              onClose={closeLeadSheet}
            />
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
