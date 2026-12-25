'use client';

import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { deleteFaqAction, moveFaqAction, saveFaqAction } from '@/data/admin/part-actions';
import type { ProjectParts } from '@/data/admin/projects';
import { pluralise } from '@/lib/format';
import { ActionForm, Area, Field } from './form';
import { Records } from './records';

type Faq = ProjectParts['faqs'][number];

export function FaqTab({ projectId, faqs }: { projectId: string; faqs: Faq[] }) {
  return (
    <Records
      title={faqs.length ? pluralise(faqs.length, 'question') : 'Questions'}
      addLabel="Add question"
      empty="No questions yet"
      items={faqs}
      nameOf={(f) => f.question}
      move={moveFaqAction.bind(null, projectId)}
      remove={deleteFaqAction.bind(null, projectId)}
      columns={[
        {
          key: 'question',
          header: 'Question and answer',
          cell: (f) => (
            <VStack gap={0}>
              <Text weight="semibold">{f.question}</Text>
              <Text type="supporting">{f.answer}</Text>
            </VStack>
          ),
        },
      ]}
      form={(faq, close) => (
        <ActionForm
          action={saveFaqAction.bind(null, projectId, faq?.id ?? null)}
          submit={faq ? 'Save question' : 'Add question'}
          onDone={close}
        >
          <Field label="Question" name="question" defaultValue={faq?.question} required />
          <Area label="Answer" name="answer" rows={5} defaultValue={faq?.answer} />
        </ActionForm>
      )}
    />
  );
}
