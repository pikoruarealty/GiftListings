'use client';

import { useState, useTransition } from 'react';
import { Check, Search, Trash2 } from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { StackItem } from '@astryxdesign/core/Stack';
import { Link } from '@astryxdesign/core/Link';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import type { AdminArticle } from '@/data/admin/articles';
import {
  removeArticlePhotoAction,
  saveArticleAction,
  searchPhotosAction,
  choosePhotoAction,
  type FoundPicture,
} from '@/data/admin/article-actions';
import { ActionForm, Area, Field, Pick, Tick, UploadForm } from './form';
import { Block, Fold, Status } from './page';
import { Run } from './run';

const LEVEL = {
  block: { label: 'Stops publishing', variant: 'error' },
  figure: { label: 'Check', variant: 'warning' },
  note: { label: 'Advice', variant: 'neutral' },
} as const;

function Checks({ article }: { article: AdminArticle }) {
  return (
    <Block title="Checks">
      {article.problems.length ? (
        article.problems.map((p) => (
          <VStack key={p.text} gap={0}>
            <Status of={LEVEL[p.kind]} />
            <Text>{p.text}</Text>
          </VStack>
        ))
      ) : (
        <Status of={{ label: 'Nothing found', variant: 'success' }} />
      )}
      <Text type="supporting">Checked when last saved. Read it through before publishing.</Text>
    </Block>
  );
}

function Commons({ article }: { article: AdminArticle }) {
  const [search, setSearch] = useState('GIFT City Gandhinagar');
  const [found, setFound] = useState<{ error: string | null; pictures: FoundPicture[] }>({
    error: null,
    pictures: [],
  });
  const [busy, start] = useTransition();
  const run = () => start(async () => setFound(await searchPhotosAction(search)));
  return (
    <VStack gap={3}>
      <HStack gap={2} vAlign="end" wrap="wrap">
        <StackItem size="fill">
          <TextInput
            label="Search Wikimedia Commons"
            value={search}
            onChange={(v) => setSearch(v)}
            width="100%"
          />
        </StackItem>
        <Button
          label="Search"
          icon={<Search aria-hidden="true" />}
          isLoading={busy}
          onClick={run}
        />
      </HStack>
      {found.error ? <Banner status="warning" title={found.error} /> : null}
      <HStack gap={4} wrap="wrap" vAlign="start">
        {found.pictures.map((picture) => (
          <VStack key={picture.title} gap={1} maxWidth={220}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={picture.preview}
              alt={picture.title}
              width={220}
              height={150}
              style={{ width: 220, height: 150, objectFit: 'cover', borderRadius: 4 }}
            />
            <Link href={picture.pageUrl} isExternalLink>
              {picture.credit}, {picture.licence}
            </Link>
            <Run
              label="Use this"
              icon={<Check aria-hidden="true" />}
              action={() => choosePhotoAction(article.id, picture.title)}
            />
          </VStack>
        ))}
      </HStack>
      <Text type="supporting">
        Open the picture first: use it only if it really shows GIFT City or its subject.
      </Text>
    </VStack>
  );
}

function Photo({ article }: { article: AdminArticle }) {
  const { image } = article;
  return (
    <Block title="Picture (optional)">
      {image ? (
        <VStack gap={2}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image.url}
            alt={image.alt}
            width={320}
            style={{ width: 320, maxWidth: '100%', borderRadius: 4 }}
          />
          <Text type="supporting">
            {image.credit} · {image.licence}
          </Text>
          <Run
            label="Remove picture"
            icon={<Trash2 aria-hidden="true" />}
            action={() => removeArticlePhotoAction(article.id)}
          />
        </VStack>
      ) : null}
      <Commons article={article} />
      <Fold title="Upload your own">
        <UploadForm
          to={{ what: 'article-photo', articleId: article.id }}
          accept="image/*"
          submit="Upload picture"
        >
          <Field label="What it shows" name="alt" required />
          <Field label="Credit (who took it)" name="credit" required />
          <Field
            label="Licence or permission"
            name="licence"
            hint="For example: our own photo, or used with the owner's permission."
            required
          />
        </UploadForm>
      </Fold>
    </Block>
  );
}

export function ArticleEditor({ article }: { article: AdminArticle }) {
  const sources = article.sources.map((s) => `${s.title} | ${s.publisher} | ${s.url}`).join('\n');
  const figures = article.problems.some((p) => p.kind === 'figure');
  return (
    <VStack gap={6}>
      <Checks article={article} />
      <Block title="Article">
        <ActionForm action={saveArticleAction.bind(null, article.id)} submit="Save">
          <Field label="Title" name="title" defaultValue={article.title} required />
          {article.publishedOn ? (
            <Text type="supporting">Address: /articles/{article.slug}</Text>
          ) : (
            <Field label="Address (after /articles/)" name="slug" defaultValue={article.slug} />
          )}
          <Area
            label="Summary, one sentence"
            name="summary"
            defaultValue={article.summary}
            rows={2}
          />
          <Area
            label="Text"
            name="body"
            hint="A blank line between paragraphs. Start a heading with ## and a list line with -."
            defaultValue={article.body}
            rows={22}
          />
          <Area
            label="Sources, one on each line: Title | Publisher | https://…"
            name="sources"
            defaultValue={sources}
            rows={3}
          />
          {article.image ? (
            <Field label="Picture description" name="alt" defaultValue={article.image.alt} />
          ) : null}
          {figures ? (
            <Tick
              label="I have checked the figures against a source listed here"
              name="figures:ok"
            />
          ) : null}
          <Pick
            label="State"
            name="status"
            options={[
              { value: 'draft', label: 'Draft' },
              { value: 'published', label: 'On the site' },
            ]}
            defaultValue={article.live ? 'published' : 'draft'}
          />
          {article.live ? (
            <Link href={`/articles/${article.slug}`} isExternalLink>
              See it on the site
            </Link>
          ) : null}
        </ActionForm>
      </Block>
      <Photo article={article} />
      {article.material ? (
        <Block>
          <Fold title="What it was written from">
            <Heading level={4}>Never shown to visitors</Heading>
            <div className="max-h-[420px] overflow-auto whitespace-pre-wrap">
              <Text>{article.material}</Text>
            </div>
          </Fold>
        </Block>
      ) : null}
    </VStack>
  );
}
