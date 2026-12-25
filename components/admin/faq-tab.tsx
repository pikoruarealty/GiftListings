'use client';

import { Plus, Trash2 } from 'lucide-react';
import { VStack } from '@astryxdesign/core/VStack';
import { deleteFaqAction, moveFaqAction, saveFaqAction } from '@/data/admin/part-actions';
import type { ProjectParts } from '@/data/admin/projects';
import { pluralise } from '@/lib/format';
import { ActionForm, Area, Field } from './form';
import { Ordered } from './ordered';
import { Block } from './page';

function FaqForm({ projectId, faq }: { projectId: string; faq?: ProjectParts['faqs'][number] }) {
  return (
    <ActionForm
      action={saveFaqAction.bind(null, projectId, faq?.id ?? null)}
      submit={faq ? 'Save question' : 'Add question'}
      icon={faq ? undefined : <Plus aria-hidden="true" />}
      clears={!faq}
    >
      <Field label="Question" name="question" defaultValue={faq?.question} required />
      <Area label="Answer" name="answer" defaultValue={faq?.answer} />
    </ActionForm>
  );
}

export function FaqTab({ projectId, faqs }: { projectId: string; faqs: ProjectParts['faqs'] }) {
  return (
    <>
      {faqs.length ? (
        <Ordered
          title={pluralise(faqs.length, 'question')}
          move={moveFaqAction.bind(null, projectId)}
          items={faqs.map((faq) => ({
            id: faq.id,
            title: faq.question,
            body: (
              <VStack gap={2}>
                <FaqForm projectId={projectId} faq={faq} />
                <ActionForm
                  action={deleteFaqAction.bind(null, projectId, faq.id)}
                  submit="Remove question"
                  variant="ghost"
                  icon={<Trash2 aria-hidden="true" />}
                />
              </VStack>
            ),
          }))}
        />
      ) : null}
      <Block title="Add a question">
        <FaqForm projectId={projectId} />
      </Block>
    </>
  );
}
