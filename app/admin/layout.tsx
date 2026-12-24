import type { Metadata } from 'next';
import '@/components/ui/astryx-styles';
import './admin.css';

export const metadata: Metadata = {
  title: { default: 'Admin', template: '%s | Admin' },
  robots: { index: false, follow: false },
};

// Never cached: what an admin sees depends on who is signed in.
export const dynamic = 'force-dynamic';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-admin className="min-h-dvh bg-surface">
      {children}
    </div>
  );
}
