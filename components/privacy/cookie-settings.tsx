'use client';

/** Cookie settings: what the site keeps, the optional items, and removing it all. */
import { useState } from 'react';
import { Link } from '@/i18n/navigation';
import { Check, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CheckboxField } from '@/components/ui/fields';
import { Sheet } from '@/components/ui/sheet';
import { clearDevice, readChoice, saveChoice } from '@/lib/privacy-choice';
import { useT } from '@/i18n/t';

export default function CookieSettings({ onClose }: { onClose: () => void }) {
  const t = useT();
  const [campaign, setCampaign] = useState(() => readChoice()?.campaign ?? false);
  const [analytics, setAnalytics] = useState(() => readChoice()?.analytics ?? false);
  const [asked, setAsked] = useState(false);

  return (
    <Sheet
      isOpen
      onOpenChange={(open) => (open ? null : onClose())}
      title={t('Cookie settings')}
      purpose="info"
    >
      <div className="flex flex-col gap-lg">
        <section className="flex flex-col gap-xs">
          <h3 className="text-title-sm text-on-surface">{t('Needed for the site to work')}</h3>
          <p className="text-body-sm text-on-surface-variant">
            {t(
              'Saved and recently viewed projects, your searches, units and currency, and the number you confirmed with its ticks. Kept on this device only.',
            )}
          </p>
        </section>
        <CheckboxField
          label={t('Campaign tracking')}
          description={t(
            'Which advert or website brought you here, sent with an enquiry. Kept 30 days.',
          )}
          checked={campaign}
          onChange={setCampaign}
        />
        <CheckboxField
          label={t('Browsing record')}
          description={t(
            'Which pages you open here, how long you spend and what you tap, under a random number. If you send a request, we see it with it. Kept 13 months.',
          )}
          checked={analytics}
          onChange={setAnalytics}
        />
        <Link href="/legal/cookies" className="text-label-lg text-primary underline">
          {t('Every item, and how long it is kept')}
        </Link>
        <Button
          fullWidth
          onClick={() => {
            saveChoice({ campaign, analytics });
            onClose();
          }}
        >
          <Check className="size-4" aria-hidden="true" />
          {t('Save choice')}
        </Button>
        <section className="flex flex-col gap-sm border-t border-outline-variant pt-lg">
          <p className="text-body-sm text-on-surface-variant">
            {t(
              asked
                ? 'Saved projects, searches and your confirmed number will be removed from this device. This does not delete enquiries already sent: ask for that under Your data.'
                : 'You can remove everything this site has kept on this device.',
            )}
          </p>
          <Button
            variant="tertiary"
            onClick={() => {
              if (!asked) return setAsked(true);
              clearDevice();
              // Start again from nothing, with what is held in memory gone too.
              window.location.reload();
            }}
          >
            <Trash2 className="size-4" aria-hidden="true" />
            {t(asked ? 'Yes, remove it' : 'Clear data on this device')}
          </Button>
        </section>
      </div>
    </Sheet>
  );
}
