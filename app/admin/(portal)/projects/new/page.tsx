import { Check } from 'lucide-react';
import { Field, Pick, UploadForm } from '@/components/admin/form';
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
        <UploadForm
          action={createProjectAction}
          submit="Create draft"
          icon={<Check aria-hidden="true" />}
          accept="application/pdf"
          label="Brochure, PDF (optional)"
          hint="Saved with the project, and read with AI if that is set up."
        >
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
        </UploadForm>
      </Block>
    </Page>
  );
}
