import { ActionForm, Field, Pick } from '@/components/admin/form';
import { STAGE_OPTIONS, TYPE_OPTIONS } from '@/components/admin/options';
import { createProjectAction } from '@/data/admin/actions';
import { listDevelopers } from '@/data/admin/projects';
import { requireAdmin } from '@/data/auth/session';

export const metadata = { title: 'New project' };

export default async function NewProjectPage() {
  await requireAdmin();
  const developers = await listDevelopers();
  return (
    <>
      <h1 className="text-headline-lg text-on-surface">New project</h1>
      <p className="text-body-md text-on-surface-variant">
        It starts as a draft. A registered project is quicker to bring in from Import.
      </p>
      <ActionForm action={createProjectAction} submit="Create draft" className="max-w-[32rem]">
        <Field label="Name" name="name" required />
        <Pick
          label="Developer"
          name="developerId"
          blank="Choose"
          options={developers.map((d) => ({ value: d.id, label: d.name }))}
          required
        />
        <Pick label="Type" name="projectType" options={TYPE_OPTIONS} />
        <Pick label="Stage" name="stage" options={STAGE_OPTIONS} />
        <Field label="Block number" name="blockNo" inputMode="numeric" required />
      </ActionForm>
    </>
  );
}
