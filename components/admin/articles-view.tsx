'use client';

import { useState } from 'react';
import { PenLine, Trash2 } from 'lucide-react';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Link } from '@astryxdesign/core/Link';
import { Pagination } from '@astryxdesign/core/Pagination';
import { StackItem } from '@astryxdesign/core/Stack';
import { Tab, TabList } from '@astryxdesign/core/TabList';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { AdminArticleLine } from '@/data/admin/articles';
import {
  dismissArticleAction,
  draftQuestionAction,
  draftTopicAction,
  newArticleAction,
} from '@/data/admin/article-actions';
import type { Topic } from '@/lib/articles/topics';
import { formatDate } from '@/lib/format';
import { ActionForm, Area, Field } from './form';
import { TabMarks } from './marks';
import { Run } from './run';

const PER_PAGE = 10;

/** One row: what it is on the left, what can be done with it on the right. */
function Row({ children, actions }: { children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="py-md">
      <HStack gap={4} vAlign="start" wrap="wrap">
        <StackItem size="fill">
          <VStack gap={1}>{children}</VStack>
        </StackItem>
        {actions}
      </HStack>
    </div>
  );
}

const ROWS = 'divide-y divide-[var(--color-border)]';

function Lines({ articles, empty }: { articles: AdminArticleLine[]; empty: string }) {
  const [page, setPage] = useState(1);
  const at = Math.min(page, Math.max(1, Math.ceil(articles.length / PER_PAGE)));
  if (!articles.length) return <EmptyState title={empty} isCompact />;
  return (
    <VStack gap={4}>
      <div className={ROWS}>
        {articles.slice((at - 1) * PER_PAGE, at * PER_PAGE).map((a) => (
          <Row
            key={a.id}
            actions={
              a.live ? null : (
                <Run
                  label="Dismiss"
                  icon={<Trash2 aria-hidden="true" />}
                  action={() => dismissArticleAction(a.id)}
                  confirm={{
                    title: 'Dismiss this draft?',
                    description: 'Its topic is not offered again.',
                  }}
                />
              )
            }
          >
            <Link href={`/admin/articles/${a.id}`}>{a.title}</Link>
            <Text type="supporting">
              {a.live
                ? `On the site since ${formatDate(a.publishedOn)}`
                : `Draft of ${formatDate(a.writtenOn)}`}
              {a.aiDrafted ? ' · first draft by AI' : ''}
            </Text>
          </Row>
        ))}
      </div>
      <Pagination page={at} onChange={setPage} totalItems={articles.length} pageSize={PER_PAGE} />
    </VStack>
  );
}

export function ArticlesView({
  articles,
  topics,
  skipped,
  modelOn,
}: {
  articles: AdminArticleLine[];
  topics: Topic[];
  skipped: { key: string; title: string; reason: string }[];
  modelOn: boolean;
}) {
  const drafts = articles.filter((a) => !a.live);
  const live = articles.filter((a) => a.live);
  const [tab, setTab] = useState(drafts.length ? 'drafts' : 'topics');
  return (
    <VStack gap={4}>
      {modelOn ? null : (
        <Text type="supporting">
          No AI model is set, so nothing is drafted: add OPENROUTER_ARTICLE_MODEL. You can still
          write an article yourself.
        </Text>
      )}
      <TabList value={tab} onChange={setTab} hasDivider>
        <Tab
          value="drafts"
          label="Drafts"
          endContent={<TabMarks count={drafts.length} selected={tab === 'drafts'} />}
        />
        <Tab
          value="live"
          label="On the site"
          endContent={<TabMarks count={live.length} selected={tab === 'live'} />}
        />
        <Tab value="topics" label="Topics" />
        <Tab value="write" label="Write" />
      </TabList>

      {tab === 'drafts' ? <Lines articles={drafts} empty="No drafts" /> : null}
      {tab === 'live' ? <Lines articles={live} empty="Nothing on the site yet" /> : null}

      {tab === 'topics' ? (
        <VStack gap={6}>
          {topics.length ? (
            <div className={ROWS}>
              {topics.map((topic) => (
                <Row
                  key={topic.key}
                  actions={
                    modelOn ? (
                      <Run
                        label="Write draft"
                        icon={<PenLine aria-hidden="true" />}
                        action={() => draftTopicAction(topic.key)}
                      />
                    ) : null
                  }
                >
                  {topic.url ? (
                    <Link href={topic.url} isExternalLink>
                      {topic.title}
                    </Link>
                  ) : (
                    <Text>{topic.title}</Text>
                  )}
                  <Text type="supporting">
                    {topic.kind === 'figures' ? 'Our GujRERA counts' : 'Official announcement'}
                    {topic.auto ? ' · drafted by itself' : ''}
                  </Text>
                </Row>
              ))}
            </div>
          ) : (
            <EmptyState title="Nothing new to write about" isCompact />
          )}
          {skipped.length ? (
            <VStack gap={2}>
              <Heading level={2}>Passed over</Heading>
              {skipped.map((s) => (
                <Text key={s.key} type="supporting">
                  {s.title}: {s.reason}
                </Text>
              ))}
            </VStack>
          ) : null}
        </VStack>
      ) : null}

      {tab === 'write' ? (
        <VStack gap={6} maxWidth={720}>
          {modelOn ? (
            <VStack gap={3}>
              <Heading level={2}>Answer a question visitors ask</Heading>
              <ActionForm action={draftQuestionAction} submit="Write draft">
                <Field label="The question" name="question" required />
                <Area
                  label="Official pages to answer from, one on each line"
                  name="links"
                  hint="Government sites, giftgujarat.in, rbi.org.in or vibrantgujarat.com."
                  rows={3}
                />
              </ActionForm>
            </VStack>
          ) : null}
          <VStack gap={3}>
            <Heading level={2}>Write it yourself</Heading>
            <ActionForm action={newArticleAction} submit="Start a draft">
              <Field label="Title" name="title" required />
            </ActionForm>
          </VStack>
        </VStack>
      ) : null}
    </VStack>
  );
}
