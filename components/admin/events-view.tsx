'use client';

import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { deleteEventAction, saveEventAction } from '@/data/admin/event-actions';
import type { AdminEvent } from '@/data/admin/events';
import { formatDate, formatDateRange } from '@/lib/format';
import { ActionForm, Area, DateField, Field, Pick } from './form';
import { Status } from './page';
import { Records } from './records';

const STATES = [
  { value: 'draft', label: 'Draft' },
  { value: 'published', label: 'On the site' },
];

export function EventsView({ events }: { events: AdminEvent[] }) {
  return (
    <Records
      title={events.length ? 'All events' : 'Events'}
      addLabel="Add event"
      empty="No events yet"
      items={events}
      nameOf={(e) => e.title}
      remove={deleteEventAction}
      columns={[
        {
          key: 'title',
          header: 'Event',
          share: 2,
          cell: (e) => (
            <VStack gap={0}>
              <Text weight="semibold">{e.title}</Text>
              <Text type="supporting">{e.venue ?? 'Venue not given'}</Text>
            </VStack>
          ),
        },
        {
          key: 'dates',
          header: 'Dates',
          cell: (e) => <Text>{formatDateRange(e.startsOn, e.endsOn)}</Text>,
        },
        {
          key: 'checked',
          header: 'Checked',
          cell: (e) => <Text>{formatDate(e.checkedOn)}</Text>,
        },
        {
          key: 'state',
          header: 'State',
          cell: (e) => (
            <Status
              of={
                e.publishStatus === 'published'
                  ? { label: 'On the site', variant: 'success' }
                  : { label: 'Draft', variant: 'neutral' }
              }
            />
          ),
        },
      ]}
      form={(event, close) => (
        <ActionForm
          action={saveEventAction.bind(null, event?.id ?? null)}
          submit={event ? 'Save event' : 'Add event'}
          onDone={close}
        >
          <Field label="Title" name="title" defaultValue={event?.title} required />
          <DateField label="First day" name="startsOn" defaultValue={event?.startsOn} />
          <DateField label="Last day" name="endsOn" defaultValue={event?.endsOn} />
          <Field label="Venue" name="venue" defaultValue={event?.venue} />
          <Field label="Organiser" name="organiser" defaultValue={event?.organiser} />
          <Area label="About it" name="summary" defaultValue={event?.summary} />
          <Field label="Event page (optional)" name="url" type="url" defaultValue={event?.url} />
          <Field
            label="Where we learned of it"
            name="sourceName"
            defaultValue={event?.sourceName}
            required
          />
          <Field
            label="Source address"
            name="sourceUrl"
            type="url"
            defaultValue={event?.sourceUrl}
          />
          <DateField label="Checked on" name="checkedOn" defaultValue={event?.checkedOn} />
          <Pick
            label="State"
            name="publishStatus"
            options={STATES}
            defaultValue={event?.publishStatus ?? 'draft'}
          />
        </ActionForm>
      )}
    />
  );
}
