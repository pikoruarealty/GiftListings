'use client';

/** The upload form, offering only the kinds of file its tab holds. */
import { useState } from 'react';
import type { AdminProject } from '@/data/admin/projects';
import { PHOTO_SECTIONS } from '@/lib/gallery';
import { Field, Pick, Tick, UploadForm } from './form';
import { FILE_OPTIONS } from './options';
import { Fields, Note } from './page';
import { formatAreaRange } from '@/lib/format';

export const DOCUMENT_KINDS = ['brochure', 'price_sheet'];

export function AddFile({
  projectId,
  documents,
  units = [],
  onDone,
}: {
  projectId: string;
  /** PDFs behind the code; otherwise pictures. */
  documents?: boolean;
  units?: AdminProject['configurations'];
  onDone: () => void;
}) {
  const options = FILE_OPTIONS.filter((o) => DOCUMENT_KINDS.includes(o.value) === !!documents);
  const [kind, setKind] = useState(options[0]!.value);
  return (
    <UploadForm to={{ what: 'file', projectId }} onDone={onDone}>
      <Fields min={260}>
        <Pick label="What it is" name="kind" options={options} onPick={setKind} />
        <Field label="Title (optional)" name="title" />
        {kind === 'photo' ? (
          <Pick label="Section" name="category" blank="Not sorted" options={PHOTO_SECTIONS} />
        ) : null}
        {kind === 'floor_plan' ? (
          <Pick
            label="Floor plan of"
            name="configurationId"
            blank="Not a unit plan"
            options={units.map((c) => ({
              value: c.id,
              label: `${c.label}, ${formatAreaRange(c.carpetAreaSqft, c.carpetAreaMaxSqft, 'sqft')}`,
            }))}
          />
        ) : null}
        <Field label="Order (optional)" name="sort" inputMode="numeric" />
      </Fields>
      {documents ? (
        <Note>
          A brochure must not carry the developer&apos;s phone or email: remove those pages first.
        </Note>
      ) : (
        <Tick name="artist" label="Artist's impression" />
      )}
    </UploadForm>
  );
}
