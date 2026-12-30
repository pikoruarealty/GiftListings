'use client';

/**
 * The requirement, asked one question at a time over the gallery it narrows. Each answer goes into
 * the page's address, where the server matches it; nothing is stored or sent to anyone.
 */
import { useEffect, useRef, useState, useTransition } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, Check, PencilLine } from 'lucide-react';
import { understandAction } from '@/app/actions';
import { useCurrency } from '@/components/providers/currency-provider';
import { useAreaUnit } from '@/components/providers/device-provider';
import { Button } from '@/components/ui/button';
import { useRouter } from '@/i18n/navigation';
import { LARGE_SQFT } from '@/lib/space';
import { useT } from '@/i18n/t';
import type { FilterOptions, ProjectSummary, UnitKind } from '@/data/types';
import { formatArea, SQFT_PER_SQM } from '@/lib/format';
import { parseListingsParams, requirementsHref, type ListingsParams } from '@/lib/listings-params';
import { FEATURES, type Feature } from '@/lib/match/features';
import { HANDOVERS } from '@/lib/match/handover';
import { OFFER_MODE_LABEL, offerModesForMode, UNIT_KIND_LABEL } from '@/lib/rules';
import { budgetSteps } from '@/lib/search-options';
import { cn } from '@/lib/utils';
import { localWords } from '@/i18n/words';
import { WindowGallery } from './window-gallery';
import styles from './requirements.module.css';

const SIZES_SQFT = [2000, 5000, 10000, 20000, 50000];
const METRO_KM = [0.5, 1, 2];
/** What a firm chooses an office by. A typed sentence can still ask for any other. */
const ASKED: Feature[] = ['parking', 'security', 'cafe', 'dining', 'meeting', 'gym', 'ev'];

/** The opening screen, then one question to a screen. */
const STEPS = ['intro', 'offer', 'kind', 'size', 'when', 'budget', 'must'] as const;
const QUESTION = {
  offer: 'Lease or buy?',
  kind: 'What kind of space?',
  size: 'How much space?',
  when: 'When do you need it?',
  budget: 'What is your budget?',
  must: 'Anything it must have?',
} as const;

const toggle = <T,>(list: T[], v: T): T[] =>
  list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

/** A large choice: words alone, bright with a mark once chosen. */
function Choice({
  chosen,
  onClick,
  children,
}: {
  chosen: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button type="button" aria-pressed={chosen} onClick={onClick} className={styles.choice}>
      {children}
    </button>
  );
}

/** A lesser choice, set in a line of its own kind. */
function Aside({
  chosen,
  onClick,
  children,
}: {
  chosen: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button type="button" aria-pressed={chosen} onClick={onClick} className={styles.aside}>
      {chosen ? <Check className="size-4" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

function Group({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div role="group" aria-label={label} className={className}>
      {children}
    </div>
  );
}

/** What the gallery starts from before anything is chosen: offices, to lease. */
function starting(params: ListingsParams, options: FilterOptions): ListingsParams {
  if (params.offer) return params;
  return {
    ...params,
    offer: 'lease',
    kinds: options.unitKinds.filter((k) => k === 'office' || k === 'full_floor_plate'),
  };
}

export function BriefStage({
  params,
  options,
  projects,
  exact,
}: {
  params: ListingsParams;
  options: FilterOptions;
  /** The buildings that answer what the address says, or the closest ones. */
  projects: ProjectSummary[];
  exact: number;
}) {
  const t = useT();
  const router = useRouter();
  const { money } = useCurrency();
  const [unit, setUnit] = useAreaUnit();
  const [busy, startTransition] = useTransition();
  const address = requirementsHref(params);
  // Shows a choice at once; the address catches up and replaces it.
  const [draft, setDraft] = useState({ address, answers: starting(params, options) });
  if (draft.address !== address) setDraft({ address, answers: starting(params, options) });
  const p = draft.answers;

  // Answers already in the address skip the opening screen.
  const [step, setStep] = useState(params.offer ? 1 : 0);
  const [words, setWords] = useState('');
  // Null until typed in: the box then shows the size already in the address.
  const [typed, setTyped] = useState<string | null>(null);
  const [ownSize, setOwnSize] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    // Without a scroll: the question sits where the last one did.
    if (moved.current) heading.current?.focus({ preventScroll: true });
  }, [step]);
  const goTo = (next: number) => {
    moved.current = true;
    setStep(next);
  };

  const show = (next: ListingsParams) => {
    setDraft({ address, answers: next });
    startTransition(() => router.replace(requirementsHref(next), { scroll: false }));
  };
  const pick = (change: Partial<ListingsParams>) => show({ ...p, ...change, page: 1 });

  const size = (sqft: number) => localWords(formatArea(sqft, unit), t);
  const typeSize = () => {
    if (typed === null) return;
    const n = Number(typed);
    pick({
      minAreaSqft: n > 0 ? Math.round(unit === 'sqm' ? n * SQFT_PER_SQM : n) : undefined,
    });
  };
  const custom = p.minAreaSqft && !SIZES_SQFT.includes(p.minAreaSqft) ? p.minAreaSqft : null;
  const isCustom = ownSize || !!custom;
  const inUnit = custom ? String(Math.round(unit === 'sqm' ? custom / SQFT_PER_SQM : custom)) : '';
  /** Picking a size, ours or their own, drops whatever was chosen before. */
  const chooseSize = (own: boolean, sqft?: number) => {
    setOwnSize(own);
    setTyped(null);
    pick({ minAreaSqft: sqft });
  };

  const finish = () => {
    const sentence = words.trim();
    const toMatches = () =>
      document.getElementById('matches')?.scrollIntoView({ behavior: 'smooth' });
    if (!sentence) {
      if (!params.offer) show(p);
      // The spreads arrive with the address; give the first answer a moment to render them.
      return window.setTimeout(toMatches, params.offer ? 0 : 600);
    }
    const href = requirementsHref(p);
    startTransition(async () => {
      try {
        const read = await understandAction(sentence, href.split('?')[1]);
        const found = new URLSearchParams(read.split('?')[1]);
        // Words that ask for a home belong to the ordinary search, still on this site.
        if (found.get('mode') !== 'commercial') return router.push(read);
        const unused = found.get('unused');
        const to = requirementsHref(parseListingsParams(Object.fromEntries(found)));
        const note = unused ? `&${new URLSearchParams({ unused })}` : '';
        router.replace(`${to}${note}#matches`);
      } catch {
        router.replace(`${requirementsHref({ ...p, q: sentence })}#matches`);
      }
    });
  };

  const years = options.possessionYears.filter((y) => y >= new Date().getFullYear());
  const ready = p.stages.includes('ready_to_move');
  const whenNot = p.stages.filter((s) => s !== 'ready_to_move');
  const name = STEPS[step]!;
  const last = step === STEPS.length - 1;
  const found = exact || projects.length;
  const see = exact
    ? t(exact === 1 ? 'See {count} building' : 'See {count} buildings', { count: exact })
    : t('See the closest');

  return (
    <div className={cn(styles.stage, 'on-dark text-white')}>
      <div className={styles.side}>
        <div className="my-auto w-full">
          <div className={styles.step}>
            <h1 className={name === 'intro' ? cn(styles.headline, styles.rise) : 'sr-only'}>
              {t('Space for your whole team')}
            </h1>

            {name === 'intro' ? (
              <p
                className={cn(
                  styles.rise,
                  'mt-lg max-w-[24rem] text-title-md font-light text-on-indigo-variant',
                )}
              >
                {t('Say what you need. The buildings that fit show on this page.')}
              </p>
            ) : (
              <div key={step} className={styles.rise}>
                <h2 ref={heading} tabIndex={-1} className={cn(styles.question, 'outline-none')}>
                  {t(QUESTION[name])}
                </h2>

                {name === 'offer' ? (
                  <Group label={t('I want to')} className={styles.choices}>
                    {offerModesForMode('commercial').map((o) => (
                      <Choice
                        key={o}
                        chosen={p.offer === o}
                        // Sale and monthly budgets are different scales.
                        onClick={() => pick({ offer: o, maxPriceInr: undefined })}
                      >
                        {t(OFFER_MODE_LABEL[o])}
                      </Choice>
                    ))}
                  </Group>
                ) : null}

                {name === 'kind' ? (
                  <Group label={t('Space type')} className={styles.choices}>
                    {options.unitKinds.map((k: UnitKind) => (
                      <Choice
                        key={k}
                        chosen={p.kinds.includes(k)}
                        onClick={() => pick({ kinds: toggle(p.kinds, k) })}
                      >
                        {t(UNIT_KIND_LABEL[k])}
                      </Choice>
                    ))}
                  </Group>
                ) : null}

                {name === 'size' ? (
                  <>
                    <Group label={t('Space needed, carpet')} className={styles.figures}>
                      {SIZES_SQFT.map((sqft) => {
                        const chosen = !isCustom && p.minAreaSqft === sqft;
                        return (
                          <Choice
                            key={sqft}
                            chosen={chosen}
                            onClick={() => chooseSize(false, chosen ? undefined : sqft)}
                          >
                            {size(sqft)}
                          </Choice>
                        );
                      })}
                      <button
                        type="button"
                        aria-pressed={isCustom}
                        onClick={() => chooseSize(!isCustom)}
                        className={cn(styles.choice, styles.own)}
                      >
                        <PencilLine className="size-5 shrink-0" aria-hidden="true" />
                        {t('Custom size')}
                      </button>
                    </Group>
                    {isCustom ? (
                      <form
                        className={cn(styles.rise, 'mt-lg')}
                        onSubmit={(e) => {
                          e.preventDefault();
                          typeSize();
                        }}
                      >
                        <label className={styles.entry}>
                          <input
                            // Only when just chosen: a size from the address must not take focus.
                            autoFocus={ownSize}
                            value={typed ?? inUnit}
                            onChange={(e) => setTyped(e.target.value.replace(/\D/g, ''))}
                            onBlur={typeSize}
                            inputMode="numeric"
                            aria-label={`${t('Custom size')}, ${t(unit === 'sqm' ? 'sq m' : 'sq ft')}`}
                            placeholder={t('Type a size')}
                          />
                          <span aria-hidden="true">{t(unit === 'sqm' ? 'sq m' : 'sq ft')}</span>
                        </label>
                      </form>
                    ) : null}
                    <div className={styles.asides}>
                      <Group label={t('Area unit')} className="flex gap-md">
                        {(['sqft', 'sqm'] as const).map((u) => (
                          <Aside
                            key={u}
                            chosen={unit === u}
                            onClick={() => {
                              // What was typed meant the other unit.
                              setTyped(null);
                              setUnit(u);
                            }}
                          >
                            {t(u === 'sqm' ? 'sq m' : 'sq ft')}
                          </Aside>
                        ))}
                      </Group>
                    </div>
                    {/* From a large size up, units on one floor count without being asked. */}
                    {(p.minAreaSqft ?? 0) < LARGE_SQFT ? (
                      <button
                        type="button"
                        aria-pressed={!!p.oneFloor}
                        onClick={() => pick({ oneFloor: p.oneFloor ? undefined : true })}
                        className={styles.tick}
                      >
                        <span className={styles.box}>
                          {p.oneFloor ? <Check className="size-4" aria-hidden="true" /> : null}
                        </span>
                        {t('Several units on one floor will do')}
                      </button>
                    ) : null}
                  </>
                ) : null}

                {name === 'when' ? (
                  <>
                    <Group label={t('Needed by')} className={styles.figures}>
                      <Choice
                        chosen={!ready && !p.possessionYear}
                        onClick={() => pick({ stages: whenNot, possessionYear: undefined })}
                      >
                        {t('Any time')}
                      </Choice>
                      {options.stages.includes('ready_to_move') ? (
                        <Choice
                          chosen={ready}
                          onClick={() =>
                            pick({
                              stages: [...whenNot, 'ready_to_move'],
                              possessionYear: undefined,
                            })
                          }
                        >
                          {t('Now')}
                        </Choice>
                      ) : null}
                      {years.map((y) => (
                        <Choice
                          key={y}
                          chosen={p.possessionYear === y}
                          onClick={() => pick({ stages: whenNot, possessionYear: y })}
                        >
                          {t('By {year}', { year: y })}
                        </Choice>
                      ))}
                    </Group>
                    {options.zones.length ? (
                      <Group label="SEZ / DTA" className={styles.asides}>
                        <Aside chosen={!p.zone} onClick={() => pick({ zone: undefined })}>
                          {t('SEZ or DTA, either')}
                        </Aside>
                        {options.zones.map((z) => (
                          <Aside key={z} chosen={p.zone === z} onClick={() => pick({ zone: z })}>
                            {z.toUpperCase()}
                          </Aside>
                        ))}
                      </Group>
                    ) : null}
                  </>
                ) : null}

                {name === 'budget' ? (
                  <Group label={t(p.offer === 'buy' ? 'Budget up to' : 'Budget per month, up to')}>
                    <p className="mt-sm text-body-md text-on-indigo-variant">
                      {t(p.offer === 'buy' ? 'Budget up to' : 'Budget per month, up to')}
                    </p>
                    <div className={styles.figures}>
                      <Choice
                        chosen={!p.maxPriceInr}
                        onClick={() => pick({ maxPriceInr: undefined })}
                      >
                        {t('No maximum')}
                      </Choice>
                      {budgetSteps('commercial', p.offer).map((v) => (
                        <Choice
                          key={v}
                          chosen={p.maxPriceInr === v}
                          onClick={() => pick({ maxPriceInr: v })}
                        >
                          {money(v)}
                        </Choice>
                      ))}
                    </div>
                  </Group>
                ) : null}

                {name === 'must' ? (
                  <>
                    <Group label={t('Must have')} className={styles.asides}>
                      {options.features
                        .filter((f) => ASKED.includes(f) || p.features.includes(f))
                        .map((f) => (
                          <Aside
                            key={f}
                            chosen={p.features.includes(f)}
                            onClick={() => pick({ features: toggle(p.features, f) })}
                          >
                            {t(FEATURES[f])}
                          </Aside>
                        ))}
                      {options.handovers.map((h) => (
                        <Aside
                          key={h}
                          chosen={p.handover === h}
                          onClick={() => pick({ handover: p.handover === h ? undefined : h })}
                        >
                          {t(HANDOVERS[h])}
                        </Aside>
                      ))}
                    </Group>
                    <Group label={t('Distance to the metro')} className={styles.asides}>
                      <Aside chosen={!p.maxMetroKm} onClick={() => pick({ maxMetroKm: undefined })}>
                        {t('Any distance to the metro')}
                      </Aside>
                      {METRO_KM.map((km) => (
                        <Aside
                          key={km}
                          chosen={p.maxMetroKm === km}
                          onClick={() => pick({ maxMetroKm: km })}
                        >
                          {t('Within {distance}', {
                            distance: km < 1 ? `${km * 1000} ${t('m')}` : `${km} ${t('km')}`,
                          })}
                        </Aside>
                      ))}
                    </Group>
                    <input
                      value={words}
                      onChange={(e) => setWords(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && finish()}
                      maxLength={200}
                      aria-label={t('Anything else, in your own words')}
                      placeholder={t('Anything else, in your own words')}
                      className={cn(styles.line, 'mt-xl w-full max-w-[28rem]')}
                    />
                  </>
                ) : null}
              </div>
            )}
          </div>

          <div className={styles.actions}>
            <Button
              className={styles.go}
              variant="inverse"
              size="lg"
              disabled={busy && last}
              onClick={() => {
                if (last) return finish();
                if (name === 'intro' && !params.offer) show(p);
                goTo(step + 1);
              }}
            >
              {last ? (
                <ArrowDown className="size-4" aria-hidden="true" />
              ) : (
                <ArrowRight className="size-4" aria-hidden="true" />
              )}
              {last ? see : t(name === 'intro' ? 'Begin' : 'Continue')}
            </Button>
            {step > 0 ? (
              <Button
                variant="tertiary"
                size="lg"
                onClick={() => goTo(step - 1)}
                className="text-white hover:bg-white/10 max-lg:order-first"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                <span className="max-lg:sr-only">{t('Back')}</span>
              </Button>
            ) : null}
            {!last && found ? (
              <Button
                variant="tertiary"
                size="lg"
                onClick={finish}
                aria-live="polite"
                className={cn(
                  styles.skip,
                  'text-on-indigo-variant hover:bg-white/10',
                  busy && 'opacity-60',
                )}
              >
                <ArrowDown className="size-4" aria-hidden="true" />
                {see}
              </Button>
            ) : null}
          </div>
        </div>

        {/* How far along, as a line; said aloud for a screen reader. */}
        <div className={styles.progress}>
          <span className="sr-only">
            {t('{step} of {total}', { step: step + 1, total: STEPS.length })}
          </span>
          <span aria-hidden="true" style={{ width: `${(step / (STEPS.length - 1)) * 100}%` }} />
        </div>
      </div>

      <div aria-busy={busy} className={cn(styles.view, busy && 'opacity-60')}>
        <WindowGallery projects={projects} />
      </div>
    </div>
  );
}
