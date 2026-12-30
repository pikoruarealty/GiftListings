'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Share2 } from 'lucide-react';
import { BackHeader } from '@/components/layout/back-header';
import { useDevice } from '@/components/providers/device-provider';
import { useToast } from '@/components/providers/toast-provider';
import { RegZoneBadge } from '@/components/ui/reg-zone-badge';
import { SaveButton } from '@/components/ui/save-button';
import { projectPageMode, regZoneTag } from '@/lib/rules';
import type { ProjectType, RegZoneInfo } from '@/data/types';
import { useT } from '@/i18n/t';

/** Small client pieces of the project page. */

export function ShareButton({ title }: { title: string }) {
  const t = useT();
  const { showToast } = useToast();
  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      // Rejects when the visitor closes the share panel: nothing to report.
      await navigator.share({ title, url }).catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast(t('Project link copied'));
    } catch {
      showToast(t('Could not copy the link'));
    }
  };
  return (
    <button
      type="button"
      onClick={share}
      data-track="share"
      aria-label={t('Share {name}', { name: title })}
      className="inline-flex size-[44px] items-center justify-center rounded-full text-on-surface hover:bg-surface-container-low"
    >
      <Share2 className="size-5" aria-hidden="true" />
    </button>
  );
}

/** Phone header. The name appears in it once the page's own heading has scrolled away. */
export function ProjectHeader({ projectId, name }: { projectId: string; name: string }) {
  const [past, setPast] = useState(false);

  useEffect(() => {
    const heading = document.getElementById('project-name');
    if (!heading) return;
    const observer = new IntersectionObserver(
      ([entry]) => setPast(!entry.isIntersecting && entry.boundingClientRect.top < 56),
      { rootMargin: '-56px 0px 0px 0px' },
    );
    observer.observe(heading);
    return () => observer.disconnect();
  }, []);

  return (
    <BackHeader
      title={name}
      backHref="/listings"
      titleHidden={!past}
      actions={
        <>
          <ShareButton title={name} />
          <SaveButton projectId={projectId} projectName={name} tone="plain" />
        </>
      }
    />
  );
}

/** Adds the project to "Recently viewed" on this device. */
export function TrackRecent({ projectId }: { projectId: string }) {
  const { store } = useDevice();
  useEffect(() => store.addRecent(projectId), [store, projectId]);
  return null;
}

const never = () => () => {};
const urlMode = () => new URLSearchParams(window.location.search).get('mode');
const noMode = () => null;

/** SEZ/DTA tag for the project page. Renders nothing outside Commercial mode. */
export function ProjectZoneBadge({
  regZone,
  projectType,
}: {
  regZone: RegZoneInfo;
  projectType: ProjectType;
}) {
  const fromUrl = useSyncExternalStore(never, urlMode, noMode);
  return (
    <RegZoneBadge tag={regZoneTag(regZone, projectType, projectPageMode(projectType, fromUrl))} />
  );
}
