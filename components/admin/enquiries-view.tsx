'use client';

import { useOptimistic, useState, useTransition } from 'react';
import { Phone, Search } from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { Divider } from '@astryxdesign/core/Divider';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { HStack } from '@astryxdesign/core/HStack';
import { Layout, LayoutContent } from '@astryxdesign/core/Layout';
import { Link } from '@astryxdesign/core/Link';
import { List, ListItem } from '@astryxdesign/core/List';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { StackItem } from '@astryxdesign/core/Stack';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Tab, TabList } from '@astryxdesign/core/TabList';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { WhatsAppIcon } from '@/components/ui/whatsapp-icon';
import { setFollowUpAction } from '@/data/admin/enquiry-actions';
import type { AdminLead, ConsentPurpose, EnquiryKind, FollowUp } from '@/data/types';
import { duration } from '@/lib/analytics/format';
import { formatIndiaDateTime } from '@/lib/format';
import { HOT_POINTS, WARM_POINTS, type Tier } from '@/lib/lead-tier';
import { isRequest } from '@/lib/enquiry';
import { formatPhone } from '@/lib/phone';
import { stageOf, type LeadStage } from '@/lib/crm/status';
import { TabMarks } from './marks';
import { Status } from './page';

/** How ready a lead looks. The reasons are in the lead's details. */
const TIER: Record<Tier, { label: string; variant: 'error' | 'warning' | 'neutral' }> = {
  hot: { label: 'Hot', variant: 'error' },
  warm: { label: 'Warm', variant: 'warning' },
  early: { label: 'Early', variant: 'neutral' },
};
const TierMark = ({ tier }: { tier: Tier | null }) =>
  tier ? <Status of={TIER[tier]} /> : <Text color="secondary">Opted out</Text>;

const KIND: Record<EnquiryKind, string> = {
  price_details: 'Price sheet',
  brochure: 'Brochure',
  units: 'Unit list',
  callback: 'Call back',
  whatsapp: 'WhatsApp',
  general: 'Question',
  quotation: 'Quotation',
  virtual_tour: 'Virtual tour',
};
/** The kinds staff filter by. Everything opened behind the code counts as a brochure. */
const GROUPS: Record<string, { label: string; has(lead: AdminLead): boolean }> = {
  all: { label: 'Everything', has: () => true },
  quotation: { label: 'Quotations', has: (l) => l.kind === 'quotation' },
  virtual_tour: { label: 'Virtual tours', has: (l) => l.kind === 'virtual_tour' },
  site_visit: { label: 'Visits', has: (l) => l.type === 'site_visit' },
  other: { label: 'Brochures', has: (l) => l.type === 'enquiry' && !isRequest(l.kind) },
};
const FOLLOW = {
  new: { label: 'New', variant: 'accent' },
  contacted: { label: 'Contacted', variant: 'warning' },
  closed: { label: 'Closed', variant: 'neutral' },
} as const;
/** The CRM's statuses, as staff read them. */
const CRM_STATUS = {
  new: { label: 'New', variant: 'accent' },
  requested: { label: 'Requested', variant: 'accent' },
  contacted: { label: 'Contacted', variant: 'warning' },
  qualified: { label: 'Qualified', variant: 'warning' },
  visit_scheduled: { label: 'Visit scheduled', variant: 'warning' },
  confirmed: { label: 'Visit confirmed', variant: 'warning' },
  closed_won: { label: 'Won', variant: 'success' },
  completed: { label: 'Visited', variant: 'success' },
  closed_lost: { label: 'Lost', variant: 'neutral' },
  cancelled: { label: 'Cancelled', variant: 'neutral' },
  no_show: { label: 'Did not come', variant: 'error' },
  spam: { label: 'Wrong number', variant: 'neutral' },
} as const;
const STAGE: Record<LeadStage, string> = { new: 'New', open: 'In progress', closed: 'Closed' };

/** Where a lead stands: the CRM's word once it is there, the staff's own tick until then. */
const stage = (lead: AdminLead): LeadStage =>
  lead.crm === 'synced' || lead.status === 'cancelled'
    ? stageOf(lead.status)
    : lead.followUp === 'contacted'
      ? 'open'
      : lead.followUp;
const state = (lead: AdminLead) =>
  lead.crm === 'synced' || lead.status === 'cancelled'
    ? CRM_STATUS[lead.status]
    : FOLLOW[lead.followUp];
const CRM = {
  pending: { label: 'Not sent', variant: 'neutral' },
  synced: { label: 'In CRM', variant: 'success' },
  failed: { label: 'Send failed', variant: 'error' },
} as const;
const CONSENT: Record<ConsentPurpose, string> = {
  enquiry: 'Being contacted',
  site_visit: 'A site visit',
  whatsapp_updates: 'WhatsApp updates',
  marketing: 'Other projects and offers',
};

type Row = AdminLead & Record<string, unknown>;

const asked = (lead: AdminLead) => (lead.kind ? KIND[lead.kind] : 'Site visit');

const who = (lead: AdminLead) => lead.name ?? formatPhone(lead.phone);

/** The campaign that brought the visitor, else the site they came from. */
function source(lead: AdminLead): string {
  const { utmSource, utmMedium, utmCampaign, referrer } = lead.attribution;
  const tags = [utmSource, utmMedium, utmCampaign].filter(Boolean).join(' / ');
  if (tags) return tags;
  try {
    return referrer ? new URL(referrer).hostname : 'Direct';
  } catch {
    return 'Direct';
  }
}

/** One lead in full, with the ways to reach the person and where the staff are with them. */
function Detail({ lead }: { lead: AdminLead }) {
  const [followUp, setShown] = useOptimistic(lead.followUp);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  const save = (value: string) =>
    start(async () => {
      setShown(value as FollowUp);
      setError((await setFollowUpAction(lead.type, lead.id, value as FollowUp)).error);
    });
  const { utmContent, landingUrl, referrer } = lead.attribution;

  return (
    <VStack gap={5}>
      <VStack gap={1}>
        <Heading level={2}>{lead.name ?? 'No name given'}</Heading>
        <Text>{formatPhone(lead.phone)}</Text>
        <HStack gap={2} vAlign="center">
          <StatusDot
            variant={lead.phoneVerified ? 'success' : 'warning'}
            label={lead.phoneVerified ? 'Number verified' : 'Number not verified'}
          />
          <Text color="secondary">
            {lead.phoneVerified ? 'Number verified' : 'Number not verified'}
          </Text>
        </HStack>
      </VStack>

      {lead.doNotContact ? (
        <Banner
          status="error"
          title="Do not contact: this person opted out or asked to be deleted."
        />
      ) : (
        <HStack gap={2} wrap="wrap">
          <Button
            label="Call"
            href={`tel:${lead.phone}`}
            variant="primary"
            icon={<Phone aria-hidden="true" />}
          />
          <Button
            label="Chat"
            href={`https://wa.me/${lead.phone.replace(/\D/g, '')}`}
            target="_blank"
            rel="noopener noreferrer"
            icon={<WhatsAppIcon className="size-4" />}
          />
        </HStack>
      )}

      {isRequest(lead.kind) && lead.status === 'cancelled' ? (
        <Banner
          status="warning"
          title={
            lead.crm === 'synced'
              ? 'The visitor cancelled this request. The CRM cannot be told, so tell the advisor.'
              : 'The visitor cancelled this request.'
          }
        />
      ) : lead.crm === 'synced' ? (
        <VStack gap={1}>
          <Text weight="semibold">Status, from the CRM</Text>
          <Status of={CRM_STATUS[lead.status]} />
          <Text type="supporting">
            {lead.advisor
              ? `With ${lead.advisor.name}${lead.advisor.phone ? `, ${formatPhone(lead.advisor.phone)}` : ''}`
              : 'No advisor yet'}
            . Change it in the CRM.
          </Text>
        </VStack>
      ) : (
        <VStack gap={2}>
          <Text weight="semibold">Follow-up</Text>
          <SegmentedControl label="Follow-up" value={followUp} onChange={save}>
            {Object.entries(FOLLOW).map(([value, f]) => (
              <SegmentedControlItem key={value} value={value} label={f.label} />
            ))}
          </SegmentedControl>
          {error ? <Banner status="error" title={error} /> : null}
        </VStack>
      )}
      {lead.crm === 'failed' ? (
        <Banner
          status="error"
          title={`The CRM did not take this lead (${lead.crmError ?? 'no reason given'}). Add it there by hand.`}
        />
      ) : null}

      {lead.tier ? (
        <VStack gap={1}>
          <Text weight="semibold">Lead tier</Text>
          <Status of={TIER[lead.tier]} />
          <Text type="supporting">
            {lead.tierPoints} points. Hot from {HOT_POINTS}, Warm from {WARM_POINTS}.
          </Text>
          {lead.tierReasons.map((reason) => (
            <Text key={reason} type="supporting">
              {reason}
            </Text>
          ))}
        </VStack>
      ) : null}

      <MetadataList>
        <MetadataListItem label="Asked for">{asked(lead)}</MetadataListItem>
        <MetadataListItem label="Project">
          <Link href={`/projects/${lead.projectSlug}`} target="_blank" rel="noopener noreferrer">
            {lead.projectName}
          </Link>
        </MetadataListItem>
        {lead.configurationLabel ? (
          <MetadataListItem label="Unit">{lead.configurationLabel}</MetadataListItem>
        ) : null}
        {lead.scheduledAt ? (
          <MetadataListItem label="Visit on">
            {formatIndiaDateTime(lead.scheduledAt)}
          </MetadataListItem>
        ) : null}
        {lead.note ? <MetadataListItem label="Note">{lead.note}</MetadataListItem> : null}
        {lead.spentSeconds !== null ? (
          <MetadataListItem label="Time on the site, last 30 days">
            {duration(lead.spentSeconds)}
          </MetadataListItem>
        ) : null}
        {lead.looked.length ? (
          <MetadataListItem label="Looked at, last 30 days">
            <VStack gap={0}>
              {lead.looked.map((p) => (
                <Text key={p.name}>
                  {p.name}, {p.views} {p.views === 1 ? 'time' : 'times'}, {duration(p.seconds)}
                </Text>
              ))}
            </VStack>
          </MetadataListItem>
        ) : null}
        {lead.visitorId ? (
          <MetadataListItem label="Visits">
            <Link href={`/admin/analytics/visitors/${lead.visitorId}`}>
              See everything they did
            </Link>
          </MetadataListItem>
        ) : null}
        <MetadataListItem label="Received">{formatIndiaDateTime(lead.createdAt)}</MetadataListItem>
        <MetadataListItem label="Reference">{lead.reference}</MetadataListItem>
        <MetadataListItem label="CRM">
          <Status of={CRM[lead.crm]} />
        </MetadataListItem>
        {lead.email ? <MetadataListItem label="Email">{lead.email}</MetadataListItem> : null}
        <MetadataListItem label="Source">{source(lead)}</MetadataListItem>
        {utmContent ? <MetadataListItem label="Ad">{utmContent}</MetadataListItem> : null}
        {referrer ? <MetadataListItem label="Came from">{referrer}</MetadataListItem> : null}
        {landingUrl ? <MetadataListItem label="First page">{landingUrl}</MetadataListItem> : null}
        {lead.consents.length ? (
          <MetadataListItem label="Agreed to">
            <VStack gap={1}>
              {lead.consents.map((c) => (
                <Text key={c.purpose}>
                  {CONSENT[c.purpose]}
                  {c.granted ? '' : ' withdrawn'}, {formatIndiaDateTime(c.acceptedAt)} (wording{' '}
                  {c.version})
                </Text>
              ))}
            </VStack>
          </MetadataListItem>
        ) : null}
      </MetadataList>
    </VStack>
  );
}

export function EnquiriesView({
  leads,
  total,
  initial,
  testCodes,
}: {
  leads: AdminLead[];
  total: number;
  /** The reference in the address, so a lead can be linked to. */
  initial: string | null;
  testCodes: boolean;
}) {
  const [follow, setFollow] = useState('all');
  const [type, setType] = useState('all');
  const [tier, setTier] = useState('all');
  const [text, setText] = useState('');
  const [selected, setSelected] = useState(initial);
  // Room for the details beside the list; narrower screens open them over it.
  const beside = useMediaQuery('(min-width: 1280px)');
  const picked = leads.find((l) => l.reference === selected) ?? null;
  const open = (reference: string | null) => {
    setSelected(reference);
    window.history.replaceState(
      null,
      '',
      reference ? `?lead=${reference}` : window.location.pathname,
    );
  };

  const q = text.trim().toLowerCase();
  // A number typed with or without spaces and its country code.
  const digits = /^[+\d\s]+$/.test(q) ? q.replace(/\D/g, '') : '';
  const rows = leads.filter(
    (l) =>
      (follow === 'all' || stage(l) === follow) &&
      GROUPS[type]!.has(l) &&
      (tier === 'all' || l.tier === tier) &&
      (!q ||
        `${l.name ?? ''} ${l.projectName} ${l.reference}`.toLowerCase().includes(q) ||
        (!!digits && l.phone.includes(digits))),
  ) as Row[];
  const count = (value: LeadStage) => leads.filter((l) => stage(l) === value).length;

  if (!leads.length) {
    return (
      <EmptyState
        title="No enquiries yet"
        description="Quotations, tours, brochure views and site visits from the site appear here."
      />
    );
  }
  const none = <EmptyState title="No enquiries match" />;

  const list = (
    <>
      {/* A table needs width: on a phone the same leads are a list. */}
      <div className="lg:hidden">
        {rows.length ? (
          <List hasDividers>
            {rows.map((l) => (
              <ListItem
                key={l.reference}
                label={who(l)}
                description={`${l.tier ? `${TIER[l.tier].label} · ` : ''}${asked(l)} · ${l.projectName} · ${formatIndiaDateTime(l.createdAt)}`}
                onClick={() => open(l.reference)}
                endContent={<Status of={state(l)} />}
              />
            ))}
          </List>
        ) : (
          none
        )}
      </div>
      <div className="max-lg:hidden">
        <Table
          data={rows}
          idKey="reference"
          hasHover
          verticalAlign="top"
          emptyState={none}
          columns={[
            {
              key: 'name',
              header: 'Person',
              renderCell: (l: Row) => (
                <VStack gap={0}>
                  <Link
                    href={`/admin/enquiries?lead=${l.reference}`}
                    onClick={(e: React.MouseEvent) => {
                      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
                      e.preventDefault();
                      open(l.reference);
                    }}
                  >
                    {who(l)}
                  </Link>
                  {l.name ? <Text type="supporting">{formatPhone(l.phone)}</Text> : null}
                </VStack>
              ),
            },
            {
              key: 'tier',
              header: 'Tier',
              renderCell: (l: Row) => <TierMark tier={l.tier} />,
            },
            {
              key: 'kind',
              header: 'Asked for',
              renderCell: (l: Row) => (
                <VStack gap={0}>
                  <Text>
                    {asked(l)}
                    {l.scheduledAt ? `, ${formatIndiaDateTime(l.scheduledAt)}` : ''}
                  </Text>
                  <Text type="supporting">
                    {[l.projectName, l.configurationLabel].filter(Boolean).join(' · ')}
                  </Text>
                </VStack>
              ),
            },
            {
              key: 'createdAt',
              header: 'Received',
              renderCell: (l: Row) => (
                <VStack gap={0}>
                  <Text>{formatIndiaDateTime(l.createdAt)}</Text>
                  <Text type="supporting">{source(l)}</Text>
                </VStack>
              ),
            },
            {
              key: 'followUp',
              header: 'Status',
              renderCell: (l: Row) => <Status of={state(l)} />,
            },
            {
              key: 'crm',
              header: 'CRM',
              renderCell: (l: Row) => <Status of={CRM[l.crm]} />,
            },
          ]}
        />
      </div>
    </>
  );

  return (
    <VStack gap={4}>
      {testCodes ? (
        <HStack gap={2} vAlign="center">
          <StatusDot variant="warning" label="Test mode" />
          <Text color="secondary">
            One-time codes are in test mode, so no number has been checked yet.
          </Text>
        </HStack>
      ) : null}
      <TabList value={follow} onChange={setFollow} hasDivider>
        {[
          ['all', 'All'] as const,
          ...(Object.keys(STAGE) as LeadStage[]).map((v) => [v, STAGE[v]] as const),
        ].map(([value, label]) => (
          <Tab
            key={value}
            value={value}
            label={label}
            endContent={
              <TabMarks
                count={value === 'all' ? leads.length : count(value)}
                selected={follow === value}
              />
            }
          />
        ))}
      </TabList>
      <HStack gap={3} vAlign="center" wrap="wrap">
        {/* Scrolls on a narrow screen rather than cutting the words short. */}
        <div className="relative max-w-full overflow-x-auto">
          <div className="w-max">
            <SegmentedControl label="Kind" value={type} onChange={setType}>
              {Object.entries(GROUPS).map(([value, group]) => (
                <SegmentedControlItem key={value} value={value} label={group.label} />
              ))}
            </SegmentedControl>
          </div>
        </div>
        <SegmentedControl label="Lead tier" value={tier} onChange={setTier}>
          <SegmentedControlItem value="all" label="Any tier" />
          {Object.entries(TIER).map(([value, mark]) => (
            <SegmentedControlItem key={value} value={value} label={mark.label} />
          ))}
        </SegmentedControl>
        <StackItem size="fill">
          <Text color="secondary">
            {rows.length} of {total}
            {total > leads.length ? `, newest ${leads.length} loaded` : ''}
          </Text>
        </StackItem>
        <TextInput
          label="Search enquiries"
          isLabelHidden
          placeholder="Name, number or project"
          type="search"
          startIcon={Search}
          value={text}
          onChange={(v) => setText(v)}
          width={260}
        />
      </HStack>

      <HStack gap={5} vAlign="stretch">
        <StackItem size="fill">{list}</StackItem>
        {beside ? (
          <>
            <Divider orientation="vertical" />
            {/* Keeps its width: the table beside it takes what is left. */}
            <aside className="w-[360px] shrink-0" aria-label="Enquiry details">
              {picked ? (
                <Detail key={picked.reference} lead={picked} />
              ) : (
                <EmptyState title="Pick a person to see the details" />
              )}
            </aside>
          </>
        ) : null}
      </HStack>

      <Dialog isOpen={!!picked && !beside} onOpenChange={(o) => !o && open(null)} width={480}>
        {picked && !beside ? (
          <Layout
            header={<DialogHeader title="Enquiry" onOpenChange={() => open(null)} />}
            content={
              <LayoutContent>
                <Detail key={picked.reference} lead={picked} />
              </LayoutContent>
            }
          />
        ) : null}
      </Dialog>
    </VStack>
  );
}
