import React, { Suspense } from 'react';
import { BlockMapClient } from '@/components/BlockMapClient';

export default function BlocksPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-surface" />}>
      <BlockMapClient />
    </Suspense>
  );
}
