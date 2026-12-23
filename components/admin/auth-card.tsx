'use client';

import { Card } from '@astryxdesign/core/Card';
import { Center } from '@astryxdesign/core/Center';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { SITE } from '@/lib/config/site';

/** The frame of every signed-out admin screen. */
export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main id="main">
      <Center minHeight="100dvh" padding={4}>
        <Card padding={6} width={420} maxWidth="100%">
          <VStack gap={4}>
            <VStack gap={1}>
              <Text type="supporting">{SITE.name} admin</Text>
              <Heading level={1}>{title}</Heading>
            </VStack>
            {children}
          </VStack>
        </Card>
      </Center>
    </main>
  );
}
