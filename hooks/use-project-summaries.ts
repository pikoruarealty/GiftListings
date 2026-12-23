'use client';

import { useEffect, useState } from 'react';
import { summariesByIdsAction } from '@/app/actions';
import type { ProjectSummary } from '@/data/types';

/**
 * Projects for ids kept on the device, in the same order. Fetches only ids it has not seen, so
 * removing one does not reload the list. Unknown or unpublished ids are left out.
 */
export function useProjectSummaries(ids: string[]) {
  const [known, setKnown] = useState<Map<string, ProjectSummary | null>>(new Map());
  const [failed, setFailed] = useState(false);
  const missing = ids.filter((id) => !known.has(id)).join(',');

  useEffect(() => {
    if (!missing) return;
    let live = true;
    const wanted = missing.split(',');
    summariesByIdsAction(wanted)
      .then((found) => {
        if (!live) return;
        setFailed(false);
        setKnown((before) => {
          const next = new Map(before);
          wanted.forEach((id) => next.set(id, null));
          found.forEach((p) => next.set(p.id, p));
          return next;
        });
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [missing]);

  return {
    projects: ids.flatMap((id) => known.get(id) ?? []),
    loading: !!missing && !failed,
    failed: failed && !!missing,
  };
}
