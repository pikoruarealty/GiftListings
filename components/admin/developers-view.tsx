'use client';

import { Grid } from '@astryxdesign/core/Grid';
import { Link } from '@astryxdesign/core/Link';
import { Table } from '@astryxdesign/core/Table';
import { saveDeveloperAction } from '@/data/admin/actions';
import { ActionForm, Area, Field } from './form';
import { Block } from './page';

interface Line extends Record<string, unknown> {
  id: string;
  name: string;
  projects: number;
}

/** The developers, with the one being added or changed in a panel beside them. */
export function DevelopersView({
  developers,
  picked,
}: {
  developers: Line[];
  picked: { id: string; name: string; about: string | null; website: string | null } | null;
}) {
  return (
    <Grid columns={{ minWidth: 300, repeat: 'fit' }} gap={6}>
      <Table
        data={developers}
        idKey="id"
        hasHover
        columns={[
          {
            key: 'name',
            header: 'Developer',
            renderCell: (d: Line) => <Link href={`/admin/developers?edit=${d.id}`}>{d.name}</Link>,
          },
          { key: 'projects', header: 'Projects' },
        ]}
      />
      {/* Keyed, so switching developers starts the fields afresh. */}
      <Block key={picked?.id ?? 'new'} title={picked ? `Edit ${picked.name}` : 'New developer'}>
        <ActionForm
          action={saveDeveloperAction.bind(null, picked?.id ?? null)}
          submit="Save"
          clears={!picked}
        >
          <Field label="Name" name="name" defaultValue={picked?.name} required />
          <Area label="About" name="about" defaultValue={picked?.about} />
          <Field label="Website" name="website" type="url" defaultValue={picked?.website} />
        </ActionForm>
      </Block>
    </Grid>
  );
}
