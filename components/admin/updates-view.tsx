'use client';

import { useState, useTransition } from 'react';
import { BellOff, RefreshCw, Trash2 } from 'lucide-react';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { AdminFollower, AdminUpdate } from '@/data/admin/updates';
import {
  addNoteAction,
  checkGujreraAction,
  dismissUpdateAction,
  publishUpdateAction,
  stopFollowerAction,
} from '@/data/admin/update-actions';
import { formatDate, formatIndiaDateTime } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { ActionForm, Area, Field, Pick, type ActionState } from './form';
import { Status } from './page';

const STATE = {
  on: { label: 'On', variant: 'success' },
  waiting: { label: 'Not confirmed', variant: 'warning' },
  off: { label: 'Off', variant: 'neutral' },
} as const;

const followersText = (n: number) => `${n} ${n === 1 ? 'follower' : 'followers'}`;

/** A button that runs one action and says what came of it. */
function Run({
  label,
  icon,
  action,
  confirm,
}: {
  label: string;
  icon: React.ReactNode;
  action: () => Promise<ActionState>;
  /** A question to answer first. */
  confirm?: { title: string; description: string };
}) {
  const [busy, start] = useTransition();
  const [result, setResult] = useState<ActionState | null>(null);
  const [asking, setAsking] = useState(false);
  const run = () => start(async () => setResult(await action()));
  return (
    <VStack gap={2}>
      <HStack>
        <Button
          label={label}
          size="sm"
          icon={icon}
          isLoading={busy}
          onClick={() => (confirm ? setAsking(true) : run())}
        />
      </HStack>
      {result?.error ? <Banner status="error" title={result.error} /> : null}
      {result?.done && !confirm ? <Text type="supporting">{result.done}</Text> : null}
      {confirm ? (
        <AlertDialog
          isOpen={asking}
          onOpenChange={setAsking}
          title={confirm.title}
          description={confirm.description}
          actionLabel={label}
          onAction={() => {
            setAsking(false);
            run();
          }}
        />
      ) : null}
    </VStack>
  );
}

function Draft({ update }: { update: AdminUpdate }) {
  const [keep, setKeep] = useState(() => new Set(update.photos.map((p) => p.url)));
  return (
    <Card padding={4}>
      <VStack gap={3}>
        <VStack gap={1}>
          <Heading level={3}>{update.project}</Heading>
          <Text weight="semibold">{update.title}</Text>
          <Text>{update.body}</Text>
          {update.detail.map((line) => (
            <Text key={line} type="supporting">
              {line}
            </Text>
          ))}
          <Text type="supporting">
            As of {formatDate(update.asOf)}. {followersText(update.followers)}.
          </Text>
        </VStack>
        <ActionForm action={publishUpdateAction.bind(null, update.id)} submit="Publish">
          {update.photos.length ? (
            <HStack gap={3} wrap="wrap" vAlign="start">
              {update.photos.map((photo, i) => (
                <VStack key={photo.url} gap={1}>
                  {/* A new tab shows it at full size before it goes out. */}
                  <a href={photo.url} target="_blank" rel="noopener noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.url}
                      alt={`Site photo ${i + 1} of ${update.project}`}
                      width={180}
                      height={135}
                      style={{ width: 180, height: 135, objectFit: 'cover', borderRadius: 4 }}
                    />
                  </a>
                  <CheckboxInput
                    label={`Keep photo ${i + 1}`}
                    htmlName={`keep:${photo.url}`}
                    value={keep.has(photo.url)}
                    onChange={(on) =>
                      setKeep((now) => {
                        const next = new Set(now);
                        if (on) next.add(photo.url);
                        else next.delete(photo.url);
                        return next;
                      })
                    }
                  />
                </VStack>
              ))}
            </HStack>
          ) : null}
        </ActionForm>
        <Run
          label="Dismiss"
          icon={<Trash2 aria-hidden="true" />}
          action={() => dismissUpdateAction(update.id)}
          confirm={{
            title: 'Dismiss this update?',
            description: 'It will not show on the site or be sent, and its photos are deleted.',
          }}
        />
      </VStack>
    </Card>
  );
}

export function UpdatesView({
  updates,
  followers,
  projects,
  missing,
}: {
  updates: AdminUpdate[];
  followers: AdminFollower[];
  projects: { value: string; label: string }[];
  missing: string[];
}) {
  const drafts = updates.filter((u) => !u.published);
  const published = updates.filter((u) => u.published);
  return (
    <VStack gap={6} maxWidth={960}>
      {missing.length ? (
        <HStack gap={2} vAlign="center">
          <StatusDot variant="warning" label="Not set up" />
          <Text color="secondary">
            Followers are not offered {missing.join(' or ')} on the live site until it is set up.
            The keys are listed in docs/deployment.md.
          </Text>
        </HStack>
      ) : null}

      <VStack gap={3}>
        <HStack gap={4} vAlign="center" wrap="wrap">
          <Heading level={2}>To review</Heading>
          <Run
            label="Check GujRERA now"
            icon={<RefreshCw aria-hidden="true" />}
            action={checkGujreraAction}
          />
        </HStack>
        {drafts.length ? (
          drafts.map((u) => <Draft key={u.id} update={u} />)
        ) : (
          <EmptyState title="Nothing to review" isCompact />
        )}
      </VStack>

      <VStack gap={3}>
        <Heading level={2}>Write a note</Heading>
        <Card padding={4}>
          <ActionForm action={addNoteAction} submit="Save as draft" clears>
            <Pick label="Project" name="projectId" options={projects} />
            <Field label="Title" name="title" required />
            <Area label="Note" name="body" />
          </ActionForm>
        </Card>
      </VStack>

      <VStack gap={3}>
        <Heading level={2}>On the site</Heading>
        {published.length ? (
          <List hasDividers>
            {published.map((u) => (
              <ListItem
                key={u.id}
                label={`${u.project}: ${u.title}`}
                description={`${u.body.replace(/\.?$/, '.')} As of ${formatDate(u.asOf)}. ${followersText(u.followers)}.`}
                endContent={
                  <Run
                    label="Take down"
                    icon={<Trash2 aria-hidden="true" />}
                    action={() => dismissUpdateAction(u.id)}
                    confirm={{
                      title: 'Take this update down?',
                      description: 'It leaves the site and its photos are deleted.',
                    }}
                  />
                }
              />
            ))}
          </List>
        ) : (
          <EmptyState title="No published updates" isCompact />
        )}
      </VStack>

      <VStack gap={3}>
        <Heading level={2}>Followers</Heading>
        {followers.length ? (
          <List hasDividers>
            {followers.map((f) => (
              <ListItem
                key={f.id}
                label={`${f.channel === 'whatsapp' ? formatPhone(f.contact) : f.contact} · ${f.project}`}
                description={`${f.channel === 'whatsapp' ? 'WhatsApp' : 'Email'} · ${f.about} · Since ${formatIndiaDateTime(f.setAt)}`}
                endContent={
                  <HStack gap={3} vAlign="center">
                    <Status of={STATE[f.state]} />
                    {f.state !== 'off' ? (
                      <Run
                        label="Stop"
                        icon={<BellOff aria-hidden="true" />}
                        action={() => stopFollowerAction(f.id)}
                      />
                    ) : null}
                  </HStack>
                }
              />
            ))}
          </List>
        ) : (
          <EmptyState
            title="No followers yet"
            description="When a visitor asks for updates on a project, they appear here."
            isCompact
          />
        )}
      </VStack>
    </VStack>
  );
}
