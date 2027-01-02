'use client';

/** Three short questions, then the listing filtered by the answers, or an alert for them. */
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { ArrowLeft, ArrowRight, Bell, Check } from 'lucide-react';
import { finderOptionsAction } from '@/app/actions';
import { useCurrency } from '@/components/providers/currency-provider';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { SelectField } from '@/components/ui/select-field';
import { Sheet } from '@/components/ui/sheet';
import { useRouter } from '@/i18n/navigation';
import { useT } from '@/i18n/t';
import type { FilterOptions, Mode, OfferMode, Stage, UnitKind } from '@/data/types';
import { listingsHref, parseListingsParams } from '@/lib/listings-params';
import { FEATURES, type Feature } from '@/lib/match/features';
import { OFFER_MODE_LABEL, STAGE_LABEL, UNIT_KIND_LABEL, offerModesForMode } from '@/lib/rules';
import { budgetSteps } from '@/lib/search-options';
import type { AlertChannels } from '@/lib/alerts/config';

// Loads only for someone who asks for an alert.
const AlertSheet = dynamic(() => import('@/components/alerts/alert-sheet'), { ssr: false });

/** The features asked about, of those some project has: the ones people choose a home by. */
const ASKED: Feature[] = [
  'pool',
  'gym',
  'garden',
  'kids',
  'parking',
  'lounge',
  'racket',
  'security',
  'work',
  'cafe',
];
const STEPS = 3;

const toggle = <T,>(list: T[], v: T): T[] =>
  list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

function Question({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-sm">
      <legend className="mb-sm text-title-sm text-on-surface">{title}</legend>
      <div className="flex flex-wrap gap-sm">{children}</div>
    </fieldset>
  );
}

function Choice({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Chip selected={selected} onClick={onClick}>
      {selected ? <Check className="size-4" aria-hidden="true" /> : null}
      {children}
    </Chip>
  );
}

export default function FinderSheet({ onClose }: { onClose: () => void }) {
  const t = useT();
  const router = useRouter();
  const { money } = useCurrency();
  const [step, setStep] = useState(1);
  const [mode, setMode] = useState<Mode>('residential');
  // No choice until made: a preset Buy would hide everything that is only for lease.
  const [chosen, setOffer] = useState<OfferMode>();
  const offer = chosen ?? 'buy';
  const [bedrooms, setBedrooms] = useState<number[]>([]);
  const [kinds, setKinds] = useState<UnitKind[]>([]);
  const [budget, setBudget] = useState('');
  const [stages, setStages] = useState<Stage[]>([]);
  const [metro, setMetro] = useState(false);
  const [features, setFeatures] = useState<Feature[]>([]);
  const [loaded, setLoaded] = useState<{
    mode: Mode;
    options: FilterOptions;
    channels: AlertChannels;
  } | null>(null);
  const options = loaded?.mode === mode ? loaded.options : null;
  const canAlert = !!(loaded?.channels.whatsapp || loaded?.channels.email);
  // Open: the alert's own sheet takes this one's place.
  const [alerting, setAlerting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void finderOptionsAction(mode).then((found) => {
      if (!cancelled) setLoaded({ mode, ...found });
    });
    return () => {
      cancelled = true;
    };
  }, [mode]);

  // Answers that mean something else on the other side start again.
  const pickMode = (next: Mode) => {
    if (next === mode) return;
    setMode(next);
    setOffer(undefined);
    setBedrooms([]);
    setKinds([]);
    setBudget('');
  };
  const pickOffer = (next: OfferMode) => {
    setOffer(next === chosen ? undefined : next);
    setBudget('');
  };

  /** The listing the answers ask for: what is shown, and what an alert watches. */
  const answers = () =>
    listingsHref({
      ...parseListingsParams({ mode }),
      // A sale budget says Buy by itself.
      offer: chosen ?? (budget ? 'buy' : undefined),
      bedrooms,
      kinds,
      maxPriceInr: Number(budget) || undefined,
      stages,
      maxMetroKm: metro ? 1 : undefined,
      features,
    });

  const show = () => {
    onClose();
    router.push(answers());
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step < STEPS) setStep(step + 1);
    else show();
  };

  // Closing the alert, set or not, goes on to the matches.
  if (alerting && loaded) {
    return (
      <AlertSheet query={answers().split('?')[1] ?? ''} channels={loaded.channels} onClose={show} />
    );
  }

  return (
    <Sheet
      isOpen
      onOpenChange={(v) => !v && onClose()}
      title={t('Help me choose')}
      subtitle={t('Question {step} of {total}', { step, total: STEPS })}
    >
      <form onSubmit={submit} className="flex flex-col gap-lg">
        {step === 1 ? (
          <>
            <Question title={t('What are you looking for?')}>
              <Choice selected={mode === 'residential'} onClick={() => pickMode('residential')}>
                {t('A home')}
              </Choice>
              <Choice selected={mode === 'commercial'} onClick={() => pickMode('commercial')}>
                {t('An office or shop')}
              </Choice>
            </Question>
            <Question title={t('I want to')}>
              {offerModesForMode(mode).map((o) => (
                <Choice key={o} selected={chosen === o} onClick={() => pickOffer(o)}>
                  {t(OFFER_MODE_LABEL[o])}
                </Choice>
              ))}
            </Question>
          </>
        ) : null}

        {step === 2 ? (
          <>
            {mode === 'residential' && options?.bedrooms.length ? (
              <Question title={t('Bedrooms')}>
                {options.bedrooms.map((b) => (
                  <Choice
                    key={b}
                    selected={bedrooms.includes(b)}
                    onClick={() => setBedrooms((l) => toggle(l, b))}
                  >
                    {b} BHK
                  </Choice>
                ))}
              </Question>
            ) : null}
            {mode === 'commercial' && options?.unitKinds.length ? (
              <Question title={t('Space type')}>
                {options.unitKinds.map((k) => (
                  <Choice
                    key={k}
                    selected={kinds.includes(k)}
                    onClick={() => setKinds((l) => toggle(l, k))}
                  >
                    {t(UNIT_KIND_LABEL[k])}
                  </Choice>
                ))}
              </Question>
            ) : null}
            <SelectField
              label={t(offer === 'buy' ? 'Budget up to' : 'Budget per month, up to')}
              value={budget}
              onChange={setBudget}
              anyLabel={t('No maximum')}
              options={budgetSteps(mode, offer).map((v) => ({
                value: String(v),
                label: money(v),
              }))}
            />
          </>
        ) : null}

        {step === 3 ? (
          <>
            {options?.stages.length ? (
              <Question title={t('Construction status')}>
                {options.stages.map((s) => (
                  <Choice
                    key={s}
                    selected={stages.includes(s)}
                    onClick={() => setStages((l) => toggle(l, s))}
                  >
                    {t(STAGE_LABEL[s])}
                  </Choice>
                ))}
              </Question>
            ) : null}
            <Question title={t('What matters?')}>
              <Choice selected={metro} onClick={() => setMetro((v) => !v)}>
                {t('Near the metro')}
              </Choice>
              {ASKED.filter((f) => options?.features.includes(f)).map((f) => (
                <Choice
                  key={f}
                  selected={features.includes(f)}
                  onClick={() => setFeatures((l) => toggle(l, f))}
                >
                  {t(FEATURES[f])}
                </Choice>
              ))}
            </Question>
          </>
        ) : null}

        {step === STEPS && canAlert ? (
          <Button variant="tertiary" onClick={() => setAlerting(true)} className="self-start px-sm">
            <Bell className="size-4" aria-hidden="true" />
            {t('Get alerts for these')}
          </Button>
        ) : null}

        <div className="flex items-center justify-between gap-sm">
          {step > 1 ? (
            <Button variant="tertiary" onClick={() => setStep(step - 1)} className="px-sm">
              <ArrowLeft className="size-4" aria-hidden="true" />
              {t('Back')}
            </Button>
          ) : (
            <span />
          )}
          <Button type="submit">
            {step < STEPS ? (
              <ArrowRight className="size-4" aria-hidden="true" />
            ) : (
              <Check className="size-4" aria-hidden="true" />
            )}
            {t(step < STEPS ? 'Next' : 'Show matches')}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}
