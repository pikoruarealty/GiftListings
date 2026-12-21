import React, { Suspense } from 'react';
import { ListingsClient } from '@/components/ListingsClient';

export default function ListingsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-surface" />}>
      <ListingsClient />
    </Suspense>
  );
}
