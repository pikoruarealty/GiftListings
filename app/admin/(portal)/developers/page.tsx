import { ActionForm, Area, Field } from '@/components/admin/form';
import { Panel } from '@/components/admin/panel';
import { saveDeveloperAction } from '@/data/admin/actions';
import { listDevelopers } from '@/data/admin/projects';
import { requireAdmin } from '@/data/auth/session';

export const metadata = { title: 'Developers' };

export default async function DevelopersPage() {
  await requireAdmin();
  const developers = await listDevelopers();
  return (
    <>
      <h1 className="text-headline-lg text-on-surface">Developers</h1>
      {[null, ...developers].map((d) => (
        <Panel key={d?.id ?? 'new'} title={d?.name ?? 'Add a developer'}>
          <ActionForm
            action={saveDeveloperAction.bind(null, d?.id ?? null)}
            submit="Save"
            className="max-w-[32rem]"
          >
            <Field label="Name" name="name" defaultValue={d?.name} required />
            <Area label="About" name="about" defaultValue={d?.about ?? ''} />
            <Field label="Website" name="website" type="url" defaultValue={d?.website ?? ''} />
          </ActionForm>
        </Panel>
      ))}
    </>
  );
}
