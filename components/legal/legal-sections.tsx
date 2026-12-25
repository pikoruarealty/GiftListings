import type { LegalSection } from '@/lib/config/legal';

/** A policy's headings, paragraphs, lists and tables. A table stacks into rows on phones. */
export function LegalSections({ sections }: { sections: LegalSection[] }) {
  return sections.map((section, i) => (
    <section key={section.heading ?? i} className="flex flex-col gap-sm">
      {section.heading ? (
        <h2 className="text-title-lg text-on-surface">{section.heading}</h2>
      ) : null}
      {section.text?.map((para) => (
        <p key={para} className="text-body-md text-on-surface">
          {para}
        </p>
      ))}
      {section.list ? (
        <ul className="list-disc pl-xl text-body-md text-on-surface">
          {section.list.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : null}
      {section.table ? (
        <dl className="divide-y divide-outline-variant border-y border-outline-variant">
          {section.table.rows.map(([first, ...rest]) => (
            <div key={first} className="flex flex-col gap-xs py-sm sm:flex-row sm:gap-lg">
              <dt className="text-title-sm break-words text-on-surface sm:w-[220px] sm:shrink-0">
                <span className="sr-only">{section.table!.head[0]}: </span>
                {first}
              </dt>
              <dd className="min-w-0 flex-1 text-body-md text-on-surface-variant">
                {rest.map((cell, n) => (
                  <p key={cell}>
                    {rest.length > 1 ? `${section.table!.head[n + 1]}: ` : ''}
                    {cell}
                  </p>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  ));
}
