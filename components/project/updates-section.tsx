/**
 * Construction progress and news a person has published, and the offer to be told of more.
 * Figures are the developer's own GujRERA filing, dated.
 */
import { ChevronDown } from 'lucide-react';
import { FollowButton } from '@/components/follow/follow-button';
import type { AlertChannels } from '@/lib/alerts/config';
import { formatDate } from '@/lib/format';
import { monthName, STAGE_NAME } from '@/lib/updates/describe';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';
import type { BuildBlock, ProjectUpdate, UpdateData } from '@/data/types';
import { ProjectSection } from './project-section';
import { SitePhotos } from './site-photos';
import { UpdateText } from './update-text';

type Construction = ProjectUpdate & { data: Extract<UpdateData, { kind: 'construction' }> };

const isConstruction = (u: ProjectUpdate): u is Construction => u.data.kind === 'construction';

/** How many filings back the history goes, and how much other news is listed. */
const HISTORY = 6;
const NEWS = 5;

function Bar({ label, percent }: { label: string; percent: number }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-container-high"
    >
      <div className="h-full bg-primary" style={{ width: `${percent}%` }} />
    </div>
  );
}

function Row({ name, percent }: { name: string; percent: number }) {
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_3rem] items-center gap-md py-xs text-body-sm">
      <span className="text-on-surface">{name}</span>
      <Bar label={name} percent={percent} />
      <span className="text-right text-on-surface tabular-nums">{Math.round(percent)}%</span>
    </li>
  );
}

/** A block still being built opens to its stages; a finished one is one line. */
function Block({ block, only }: { block: BuildBlock; only: boolean }) {
  const t = useT();
  const name = only ? t('Stage by stage') : block.name;
  const percent = only || block.percent === null ? null : `${Math.round(block.percent)}%`;
  if (block.percent === 100 || !block.stages.length) {
    return only ? null : (
      <li className="flex justify-between gap-md border-b border-outline-variant py-md text-body-md">
        <span className="text-on-surface">{block.name}</span>
        <span className="text-on-surface tabular-nums">{percent}</span>
      </li>
    );
  }
  return (
    <li className="border-b border-outline-variant">
      <details className="group">
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-md text-body-md text-on-surface">
          <span>{name}</span>
          <span className="flex items-center gap-sm tabular-nums">
            {percent}
            <ChevronDown
              className="size-4 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </span>
        </summary>
        <ul className="pb-md">
          {block.stages.map((s) => (
            <Row key={s.key} name={t(STAGE_NAME[s.key])} percent={s.percent} />
          ))}
        </ul>
      </details>
    </li>
  );
}

function Progress({ update, project }: { update: Construction; project: string }) {
  const t = useT();
  const { percent, blocks, history } = update.data;
  const date = localWords(formatDate(update.asOf), t) ?? '';
  const past = history.slice(-HISTORY);
  return (
    <div className="flex flex-col gap-lg">
      {percent !== null ? (
        <div className="flex flex-col gap-sm">
          <p className="flex items-baseline gap-sm">
            <span className="text-headline-lg text-on-surface tabular-nums">
              {Math.round(percent)}%
            </span>
            <span className="text-body-md text-on-surface-variant">{t('built')}</span>
          </p>
          <div className="flex">
            <Bar label={t('{name} construction progress', { name: project })} percent={percent} />
          </div>
        </div>
      ) : null}
      <p className="text-body-sm text-on-surface-variant">
        {t('As of {date}.', { date })} {t('As the developer filed with GujRERA.')}
      </p>
      {blocks.some((b) => b.percent !== 100) ? (
        <ul className="border-t border-outline-variant">
          {blocks.map((block) => (
            <Block key={block.name} block={block} only={blocks.length === 1} />
          ))}
        </ul>
      ) : null}
      {update.photos.length ? (
        <SitePhotos photos={update.photos} caption={t('Site photo of {name}', { name: project })} />
      ) : null}
      {past.length > 1 ? (
        <div>
          <h3 className="text-title-sm text-on-surface">{t('Progress at earlier filings')}</h3>
          <ul className="mt-sm">
            {past.map((point) => (
              <Row key={point.month} name={monthName(point.month, t)} percent={point.percent} />
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

export function UpdatesSection({
  project,
  updates,
  channels,
}: {
  project: { slug: string; name: string };
  /** Published, newest first. */
  updates: ProjectUpdate[];
  channels: AlertChannels;
}) {
  const t = useT();
  // The newest progress of each registration; a project may be built in phases.
  const latest = [
    ...new Map(
      updates
        .filter(isConstruction)
        .reverse()
        .map((u) => [u.data.blocks.map((b) => b.name).join(), u]),
    ).values(),
  ];
  const news = updates.filter((u) => !isConstruction(u)).slice(0, NEWS);
  const canFollow = channels.whatsapp || channels.email;

  return (
    <ProjectSection
      id="updates"
      title={t('Construction and updates')}
      aside={canFollow ? <FollowButton project={project} channels={channels} /> : null}
    >
      {latest.map((update) => (
        <Progress key={update.id} update={update} project={project.name} />
      ))}
      {news.length ? (
        <ul className="border-t border-outline-variant">
          {news.map((update) => (
            <li key={update.id} className="border-b border-outline-variant py-md last:border-b-0">
              <UpdateText data={update.data} />
              <span className="mt-xs block text-body-sm text-on-surface-variant">
                {localWords(formatDate(update.asOf), t)}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {!updates.length ? (
        <p className="text-body-md text-on-surface-variant">
          {t(
            'Ask to be told about construction progress with site photos, price, and rent or lease.',
          )}
        </p>
      ) : null}
    </ProjectSection>
  );
}
