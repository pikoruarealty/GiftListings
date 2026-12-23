import { Download } from 'lucide-react';
import { ActionForm, Field } from '@/components/admin/form';
import { importAction } from '@/data/admin/actions';
import { requireAdmin } from '@/data/auth/session';

export const metadata = { title: 'Import' };

// GujRERA is slow: a large project's unit list takes a while.
export const maxDuration = 120;

export default async function ImportPage() {
  await requireAdmin();
  return (
    <>
      <h1 className="text-headline-lg text-on-surface">Import from GujRERA</h1>
      <p className="max-w-[40rem] text-body-md text-on-surface-variant">
        Makes a draft from the public registration: name, developer, unit sizes, floor table,
        location and the walking distance to the metro. It can take a minute. Check everything
        before publishing: GujRERA does not say bedrooms, prices, amenities or what is on offer.
      </p>
      <ActionForm
        action={importAction}
        submit="Import as draft"
        className="max-w-[32rem]"
        icon={<Download className="size-4" aria-hidden="true" />}
      >
        <Field
          label="Registration number, or its code"
          name="registration"
          hint="The code is the part like CAA10420."
          required
        />
        <Field label="Block number (only if the import asks)" name="blockNo" inputMode="numeric" />
      </ActionForm>
    </>
  );
}
