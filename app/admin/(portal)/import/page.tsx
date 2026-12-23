import { Download } from 'lucide-react';
import { BringInAll } from '@/components/admin/bring-in-all';
import { Field, UploadForm } from '@/components/admin/form';
import { Block, Page } from '@/components/admin/page';
import { importAction } from '@/data/admin/actions';
import { requireAdmin } from '@/data/auth/session';

export const metadata = { title: 'Import' };

// GujRERA is slow: a large project's unit list takes a while.
export const maxDuration = 120;

export default async function ImportPage() {
  await requireAdmin();
  return (
    <Page
      title="Import from GujRERA"
      lead="Makes a draft from the public registration: name, developer, unit sizes, floor table, location and the walking distance to the metro. Check everything before publishing: GujRERA does not say bedrooms, prices, amenities or what is on offer."
      width={640}
    >
      <Block title="Every GIFT City project">
        <BringInAll />
      </Block>
      <Block title="One project">
        <UploadForm
          action={importAction}
          submit="Import as draft"
          icon={<Download aria-hidden="true" />}
          accept="application/pdf"
          label="Brochure, PDF (optional)"
          hint="Saved with the project, and read with AI if that is set up."
        >
          <Field
            label="Registration number, or its code"
            name="registration"
            hint="The code is the part like CAA10420. It can take a minute."
            required
          />
          <Field
            label="Block number (only if the import asks)"
            name="blockNo"
            inputMode="numeric"
          />
        </UploadForm>
      </Block>
    </Page>
  );
}
