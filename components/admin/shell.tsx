import Link from 'next/link';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { signOutAction } from '@/data/auth/actions';
import { SITE } from '@/lib/config/site';

const LINKS = [
  { href: '/admin', label: 'Projects' },
  { href: '/admin/developers', label: 'Developers' },
  { href: '/admin/import', label: 'Import' },
];

/** The bar above every signed-in admin screen. */
export function AdminShell({ email, children }: { email: string; children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-outline-variant bg-surface-container-lowest">
        <div className="mx-auto flex max-w-[64rem] flex-wrap items-center gap-x-lg px-lg py-sm">
          <Link href="/admin" className="text-title-md text-primary">
            {SITE.name} admin
          </Link>
          <nav aria-label="Admin" className="flex gap-md">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="inline-flex min-h-[44px] items-center text-label-lg text-on-surface hover:text-primary"
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <form action={signOutAction} className="ml-auto flex items-center gap-sm">
            <span className="text-label-md text-on-surface-variant max-sm:sr-only">{email}</span>
            <Button type="submit" variant="tertiary" className="px-sm">
              <LogOut className="size-4" aria-hidden="true" />
              Sign out
            </Button>
          </form>
        </div>
      </header>
      <main id="main" className="mx-auto flex max-w-[64rem] flex-col gap-lg px-lg py-lg">
        {children}
      </main>
    </>
  );
}
