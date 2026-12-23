import { ActionForm, Field, Pick } from '@/components/admin/form';
import { STAGE_OPTIONS, TYPE_OPTIONS } from '@/components/admin/options';
import { Block, Page } from '@/components/admin/page';
import { createProjectAction } from '@/data/admin/actions';
import { listDevelopers } from '@/data/admin/projects';
import { requireAdmin } from '@/data/auth/session';

export const metadata = { title: 'New project' };

export default async function NewProjectPage() {
  await requireAdmin();
  const developers = await listDevelopers();
  return (
    <Page
      title="New project"
      lead="It starts as a draft. A registered project is quicker to bring in from Import."
      back={{ href: '/admin', label: 'Projects' }}
      width={640}
    >
      <Block>
        <ActionForm action={createProjectAction} submit="Create draft">
          <Field label="Name" name="name" required />
          <Pick
            label="Developer"
            name="developerId"
            blank="Choose a developer"
            options={developers.map((d) => ({ value: d.id, label: d.name }))}
          />
          <Pick label="Type" name="projectType" options={TYPE_OPTIONS} />
          <Pick label="Stage" name="stage" options={STAGE_OPTIONS} />
          <Field label="Block number" name="blockNo" inputMode="numeric" required />
        </ActionForm>
      </Block>
    </Page>
  );
}
