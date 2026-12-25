'use client';

/** Cookie settings: what the site keeps, the one optional item, and removing it all. */
import { useState } from 'react';
import Link from 'next/link';
import { Check, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CheckboxField } from '@/components/ui/fields';
import { Sheet } from '@/components/ui/sheet';
import { clearDevice, readChoice, saveChoice } from '@/lib/privacy-choice';

export default function CookieSettings({ onClose }: { onClose: () => void }) {
  const [campaign, setCampaign] = useState(() => readChoice()?.campaign ?? false);
  const [asked, setAsked] = useState(false);

  return (
    <Sheet
      isOpen
      onOpenChange={(open) => (open ? null : onClose())}
      title="Cookie settings"
      purpose="info"
    >
      <div className="flex flex-col gap-lg">
        <section className="flex flex-col gap-xs">
          <h3 className="text-title-sm text-on-surface">Needed for the site to work</h3>
          <p className="text-body-sm text-on-surface-variant">
            Saved and recently viewed projects, your searches, units and currency, and the number
            you confirmed with its ticks. Kept on this device only.
          </p>
        </section>
        <CheckboxField
          label="Campaign tracking"
          description="Which advert or website brought you here, sent with an enquiry. Kept 30 days."
          checked={campaign}
          onChange={setCampaign}
        />
        <Link href="/legal/cookies" className="text-label-lg text-primary underline">
          Every item, and how long it is kept
        </Link>
        <Button
          fullWidth
          onClick={() => {
            saveChoice(campaign);
            onClose();
          }}
        >
          <Check className="size-4" aria-hidden="true" />
          Save choice
        </Button>
        <section className="flex flex-col gap-sm border-t border-outline-variant pt-lg">
          <p className="text-body-sm text-on-surface-variant">
            {asked
              ? 'Saved projects, searches and your confirmed number will be removed from this device. This does not delete enquiries already sent: ask for that under Your data.'
              : 'You can remove everything this site has kept on this device.'}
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
            {asked ? 'Yes, remove it' : 'Clear data on this device'}
          </Button>
        </section>
      </div>
    </Sheet>
  );
}
