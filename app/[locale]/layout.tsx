import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { ChatLauncher } from '@/components/assistant/chat-launcher';
import { ContactClicks } from '@/components/layout/contact-clicks';
import { PageViews } from '@/components/layout/page-views';
import { routing } from '@/i18n/routing';
import { assistantOn } from '@/lib/ai/assistant';
import { isLanguage } from '@/lib/config/consent';
import { GUIDE } from '@/lib/config/guide';

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const language = isLanguage(locale) ? locale : 'en';
  return (
    <>
      <ContactClicks />
      <PageViews />
      {children}
      {assistantOn() ? (
        <ChatLauncher
          language={language}
          terms={Object.fromEntries(GUIDE.map((e) => [e.id, e.term[language]]))}
        />
      ) : null}
    </>
  );
}
