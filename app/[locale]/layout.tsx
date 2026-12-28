import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { routing } from '@/i18n/routing';
import { ContactClicks } from '@/components/layout/contact-clicks';

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  if (!hasLocale(routing.locales, (await params).locale)) notFound();
  return (
    <>
      <ContactClicks />
      {children}
    </>
  );
}
