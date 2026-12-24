'use client';

import { Tab, TabList } from '@astryxdesign/core/TabList';
import { TabMarks } from './marks';

/** Sections of one record. Each is its own address, so a save keeps you where you were. */
export function SectionTabs({
  base,
  current,
  tabs,
}: {
  base: string;
  current: string;
  tabs: { value: string; label: string; count?: number; missing?: boolean }[];
}) {
  return (
    <TabList value={current} onChange={() => {}} hasDivider>
      {tabs.map((t) => (
        <Tab
          key={t.value}
          value={t.value}
          label={t.label}
          href={`${base}?tab=${t.value}`}
          endContent={
            t.count != null || t.missing ? (
              <TabMarks count={t.count} missing={t.missing} selected={t.value === current} />
            ) : undefined
          }
        />
      ))}
    </TabList>
  );
}
