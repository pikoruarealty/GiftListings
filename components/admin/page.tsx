'use client';

/** The pieces every admin page is laid out with. */
import { ArrowLeft } from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { Divider } from '@astryxdesign/core/Divider';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Link } from '@astryxdesign/core/Link';
import { StackItem } from '@astryxdesign/core/Stack';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { cn } from '@/lib/utils';

export function Page({
  title,
  lead,
  status,
  back,
  actions,
  width = 960,
  children,
}: {
  title: string;
  lead?: string;
  status?: { live: boolean; label: string };
  back?: { href: string; label: string };
  actions?: React.ReactNode;
  /** 640 suits a form, 960 mixed content, '100%' a table. */
  width?: number | '100%';
  children: React.ReactNode;
}) {
  return (
    <VStack gap={6} maxWidth={width}>
      <VStack gap={2}>
        {back ? (
          <Link href={back.href}>
            <HStack gap={1} vAlign="center">
              <ArrowLeft size={16} aria-hidden="true" />
              {back.label}
            </HStack>
          </Link>
        ) : null}
        <HStack gap={4} vAlign="start" wrap="wrap">
          <StackItem size="fill">
            <VStack gap={1}>
              <Heading level={1}>{title}</Heading>
              {status ? (
                <HStack gap={2} vAlign="center">
                  <StatusDot variant={status.live ? 'success' : 'neutral'} label={status.label} />
                  <Text color="secondary">{status.label}</Text>
                </HStack>
              ) : null}
              {lead ? <Text color="secondary">{lead}</Text> : null}
            </VStack>
          </StackItem>
          {actions}
        </HStack>
      </VStack>
      {children}
    </VStack>
  );
}

/** The page's work, with a panel beside it on a wide screen and above it on a narrow one. */
export function WithAside({
  aside,
  children,
}: {
  aside: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    // Reversed when stacked, so on a phone the checklist comes before the form.
    <div className="flex flex-col-reverse gap-xl lg:flex-row lg:items-start">
      <div className="min-w-0 flex-1">
        <VStack gap={6}>{children}</VStack>
      </div>
      <div className="lg:sticky lg:top-lg lg:w-[300px] lg:shrink-0">{aside}</div>
    </div>
  );
}

/** Something waiting on the person, with the way to it. */
export function Notice({
  title,
  text,
  href,
  label,
}: {
  title: string;
  text: string;
  href: string;
  label: string;
}) {
  return (
    <Card padding={4}>
      <HStack gap={4} vAlign="center" wrap="wrap">
        <StackItem size="fill">
          <VStack gap={0}>
            <Text weight="semibold">{title}</Text>
            <Text color="secondary">{text}</Text>
          </VStack>
        </StackItem>
        <Button href={href} label={label} variant="primary" />
      </HStack>
    </Card>
  );
}

/** Edits to a published project that visitors do not see yet. */
export function Waiting({ parts }: { parts: string[] }) {
  return (
    <Banner
      status="warning"
      title="Changes not published yet"
      description={`Visitors still see the version last published. Changed: ${parts.join(', ')}.`}
    />
  );
}

/** Far apart on the colour wheel, so states are told apart at a glance. */
const DOT = {
  success: 'bg-[var(--color-data-categorical-green)]',
  accent: 'bg-[var(--color-data-categorical-blue)]',
  warning: 'bg-[var(--color-data-categorical-orange)]',
  error: 'bg-[var(--color-data-categorical-red)]',
  neutral: 'bg-[var(--color-data-neutral)]',
} as const;

/** A state as a dot and its word: colour never carries it alone. */
export function Status({ of }: { of: { label: string; variant: keyof typeof DOT } }) {
  return (
    <span className="whitespace-nowrap">
      <HStack gap={2} vAlign="center">
        <span
          className={cn('size-[10px] shrink-0 rounded-full', DOT[of.variant])}
          aria-hidden="true"
        />
        <Text>{of.label}</Text>
      </HStack>
    </span>
  );
}

/** One self-contained group of settings. */
export function Block({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <Card padding={5}>
      <VStack gap={4}>
        {title ? <Heading level={2}>{title}</Heading> : null}
        {children}
      </VStack>
    </Card>
  );
}

/** Fields side by side where there is room, one column where there is not. */
export function Fields({ min = 240, children }: { min?: number; children: React.ReactNode }) {
  return (
    <Grid columns={{ minWidth: min, repeat: 'fill' }} gap={4}>
      {children}
    </Grid>
  );
}

/** A link drawn as the page's main button. */
export function PageLink({
  href,
  label,
  icon,
  quiet,
}: {
  href: string;
  label: string;
  icon?: React.ReactNode;
  quiet?: boolean;
}) {
  return <Button href={href} label={label} icon={icon} variant={quiet ? 'secondary' : 'primary'} />;
}

/** A line of supporting text. */
export function Note({ children }: { children: React.ReactNode }) {
  return <Text color="secondary">{children}</Text>;
}

export function Words({ children }: { children: React.ReactNode }) {
  return <Text>{children}</Text>;
}

/** One record in a list: what it is, then what can be done with it. */
export function Line({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <HStack gap={4} vAlign="center" wrap="wrap">
      <StackItem size="fill">
        <VStack gap={0}>
          <Text weight="semibold">{title}</Text>
          {note ? <Text type="supporting">{note}</Text> : null}
        </VStack>
      </StackItem>
      {children}
    </HStack>
  );
}

export function OpenLink({
  href,
  label,
  newTab,
}: {
  href: string;
  label: string;
  newTab?: boolean;
}) {
  return (
    <Link href={href} isExternalLink={newTab}>
      {label}
    </Link>
  );
}

export function Stack({ children, gap = 4 }: { children: React.ReactNode; gap?: 2 | 3 | 4 | 6 }) {
  return <VStack gap={gap}>{children}</VStack>;
}

/** A group that can be folded away, for long lists of the same thing. */
export function Fold({
  title,
  open,
  children,
}: {
  title: string;
  open?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Collapsible trigger={<Heading level={3}>{title}</Heading>} defaultIsOpen={!!open}>
      <VStack gap={4} paddingBlock={3}>
        {children}
      </VStack>
    </Collapsible>
  );
}

export function Rule() {
  return <Divider />;
}
