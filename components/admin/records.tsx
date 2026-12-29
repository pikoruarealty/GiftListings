'use client';

/**
 * A project's records of one kind (unit types, towers, questions, files) as a table: scan the
 * columns, edit or add in a dialog, and confirm before removing.
 */
import { useState, useTransition } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Layout, LayoutContent } from '@astryxdesign/core/Layout';
import { StackItem } from '@astryxdesign/core/Stack';
import { pixel, proportional, Table } from '@astryxdesign/core/Table';
import { VStack } from '@astryxdesign/core/VStack';
import type { ActionState } from './form';

export interface Column<T> {
  key: string;
  header: string;
  /** Its share of the table; 1 unless the column holds names. */
  share?: number;
  cell: (item: T) => React.ReactNode;
}

type Row = Record<string, unknown> & { id: string };

export function Records<T extends { id: string }>({
  title,
  addLabel,
  items,
  columns,
  nameOf,
  form,
  remove,
  move,
  extra,
  empty,
  width = 720,
  removeNote,
}: {
  title: string;
  addLabel: string;
  items: T[];
  columns: Column<T>[];
  /** What a row is called, for its buttons and the confirmation. */
  nameOf: (item: T) => string;
  /** The dialog's form: empty to add, filled to change one. Absent item means adding. */
  form: (item: T | undefined, close: () => void) => React.ReactNode;
  remove: (id: string) => Promise<ActionState>;
  /** Given when the order is the person's to set. */
  move?: (id: string, direction: -1 | 1) => Promise<ActionState>;
  /** More ways to reach a row's content, before Edit. */
  extra?: (item: T) => React.ReactNode;
  empty: string;
  width?: number;
  /** What removing does, when the row is not part of a project. */
  removeNote?: string;
}) {
  // null: closed. '': adding. Otherwise the row being changed.
  const [editing, setEditing] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const close = () => setEditing(null);
  const act = (work: () => Promise<ActionState>) =>
    start(async () => setError((await work()).error));

  const index = new Map(items.map((item, i) => [item.id, i]));
  const of = (row: Row) => items[index.get(row.id)!]!;
  const open = items.find((i) => i.id === editing);

  const table = [
    ...(move
      ? [
          {
            key: 'order',
            header: 'Order',
            renderCell: (row: Row) => {
              const i = index.get(row.id)!;
              return (
                <HStack gap={0}>
                  <Button
                    label={`Move ${nameOf(of(row))} up`}
                    tooltip="Move up"
                    variant="ghost"
                    isIconOnly
                    icon={<ArrowUp aria-hidden="true" />}
                    isDisabled={i === 0 || busy}
                    onClick={() => act(() => move(row.id, -1))}
                  />
                  <Button
                    label={`Move ${nameOf(of(row))} down`}
                    tooltip="Move down"
                    variant="ghost"
                    isIconOnly
                    icon={<ArrowDown aria-hidden="true" />}
                    isDisabled={i === items.length - 1 || busy}
                    onClick={() => act(() => move(row.id, 1))}
                  />
                </HStack>
              );
            },
          },
        ]
      : []),
    ...columns.map((c) => ({
      key: c.key,
      header: c.header,
      // The floor keeps a name whole: a narrow screen scrolls the table sideways instead.
      ...(c.share ? { width: proportional(c.share, { minWidth: 180 }) } : {}),
      renderCell: (row: Row) => c.cell(of(row)),
    })),
    {
      key: 'actions',
      header: '',
      align: 'end' as const,
      // Fixed, so the buttons never wrap when a name column takes a larger share.
      width: pixel(extra ? 180 : 112),
      renderCell: (row: Row) => (
        <HStack gap={1} hAlign="end" vAlign="center">
          {extra?.(of(row))}
          <Button
            label={`Edit ${nameOf(of(row))}`}
            tooltip="Edit"
            variant="ghost"
            isIconOnly
            icon={<Pencil aria-hidden="true" />}
            onClick={() => setEditing(row.id)}
          />
          <Button
            label={`Remove ${nameOf(of(row))}`}
            tooltip="Remove"
            variant="ghost"
            isIconOnly
            icon={<Trash2 aria-hidden="true" />}
            isDisabled={busy}
            onClick={() => setLeaving(of(row))}
          />
        </HStack>
      ),
    },
  ];

  return (
    <Card padding={5}>
      <VStack gap={4}>
        <HStack gap={4} vAlign="center" wrap="wrap">
          <StackItem size="fill">
            <Heading level={2}>{title}</Heading>
          </StackItem>
          <Button
            label={addLabel}
            variant="primary"
            icon={<Plus aria-hidden="true" />}
            onClick={() => setEditing('')}
          />
        </HStack>
        {error ? <Banner status="error" title={error} /> : null}
        {items.length ? (
          <Table data={items as unknown as Row[]} columns={table} idKey="id" hasHover />
        ) : (
          <EmptyState title={empty} isCompact />
        )}
      </VStack>

      <RecordDialogs
        width={width}
        editing={editing}
        title={open ? `Edit ${nameOf(open)}` : addLabel}
        onClose={close}
        form={() => form(open, close)}
        leaving={leaving ? nameOf(leaving) : null}
        removeNote={removeNote}
        onKeep={() => setLeaving(null)}
        onRemove={() => {
          const id = leaving!.id;
          setLeaving(null);
          act(() => remove(id));
        }}
      />
    </Card>
  );
}

/** The dialog that adds or changes a record, and the question asked before removing one. */
export function RecordDialogs({
  editing,
  title,
  form,
  onClose,
  leaving,
  onKeep,
  onRemove,
  width = 720,
  removeNote = 'It is taken off the project at once. This cannot be undone.',
}: {
  /** null: closed. */
  editing: string | null;
  title: string;
  form: () => React.ReactNode;
  onClose: () => void;
  /** The name of what is about to be removed, or null. */
  leaving: string | null;
  onKeep: () => void;
  onRemove: () => void;
  width?: number;
  removeNote?: string;
}) {
  return (
    <>
      <Dialog
        isOpen={editing !== null}
        onOpenChange={(o) => !o && onClose()}
        width={width}
        maxHeight="88dvh"
        purpose="form"
      >
        {editing !== null ? (
          <Layout
            header={<DialogHeader title={title} onOpenChange={onClose} hasDivider />}
            content={<LayoutContent>{form()}</LayoutContent>}
          />
        ) : null}
      </Dialog>

      <AlertDialog
        isOpen={leaving !== null}
        onOpenChange={(o) => !o && onKeep()}
        title={leaving === null ? 'Remove' : `Remove ${leaving}?`}
        description={removeNote}
        actionLabel="Remove"
        onAction={onRemove}
      />
    </>
  );
}
