'use client';

import { useState } from 'react';
import type { AdminAd } from '@/data/admin/ads';
import { removeAdAction } from '@/data/admin/ad-actions';
import { AD_PLACES, AD_SIZES, AD_STATES, type AdSize } from '@/lib/ads';
import { formatDateRange } from '@/lib/format';
import { DateField, Field, Pick, Tick, UploadForm } from './form';
import { Fields, Note, Status } from './page';
import { Records } from './records';

const DOT = { running: 'success', later: 'accent', ended: 'neutral', off: 'neutral' } as const;

const SIZES = Object.entries(AD_SIZES).map(([value, size]) => ({ value, label: size.label }));

const placeNames = (ad: AdminAd) =>
  AD_PLACES.filter((p) => ad.places.includes(p.value))
    .map((p) => p.label)
    .join(', ');

function AdForm({ ad, today, close }: { ad?: AdminAd; today: string; close: () => void }) {
  const [size, setSize] = useState<AdSize>(ad?.size ?? 'wide');
  const { minWidth, minHeight } = AD_SIZES[size];
  return (
    <UploadForm
      to={{ what: 'ad', adId: ad?.id ?? '' }}
      accept="image/*"
      label={ad ? 'New picture (leave empty to keep it)' : 'Picture'}
      hint={`At least ${minWidth} × ${minHeight} pixels for this size. Anything outside its shape is cut from the middle. Changing the size needs the picture again.`}
      submit="Save"
      onDone={close}
    >
      <Fields>
        <Field label="Advertiser" name="advertiser" defaultValue={ad?.advertiser} required />
        <Field
          label="Link"
          name="url"
          type="url"
          defaultValue={ad?.url}
          hint="Starts https://"
          required
        />
      </Fields>
      <Pick
        label="Size"
        name="size"
        options={SIZES}
        defaultValue={size}
        onPick={(v) => setSize(v as AdSize)}
      />
      <Field label="Caption (optional)" name="caption" defaultValue={ad?.caption} />
      <Field label="What the picture shows" name="alt" defaultValue={ad?.alt} required />
      <Fields>
        <DateField label="Starts on" name="startsOn" defaultValue={ad?.startsOn ?? today} />
        <DateField label="Ends on" name="endsOn" defaultValue={ad?.endsOn} />
      </Fields>
      <Note>Where it shows</Note>
      {AD_PLACES.map((p) => (
        <Tick
          key={p.value}
          label={p.label}
          name={`place_${p.value}`}
          defaultChecked={ad?.places.includes(p.value)}
        />
      ))}
      <Tick label="On" name="active" defaultChecked={ad?.active ?? true} />
    </UploadForm>
  );
}

export function AdsView({ ads, today }: { ads: AdminAd[]; today: string }) {
  return (
    <Records<AdminAd>
      title="Banners"
      addLabel="Add a banner"
      items={ads}
      nameOf={(ad) => ad.advertiser}
      remove={removeAdAction}
      removeText="It comes off the site at once and its counts go with it. This cannot be undone."
      empty="No banners yet. Nothing shows on the site."
      columns={[
        { key: 'number', header: 'Sr. no.', width: 80, cell: (ad) => ads.indexOf(ad) + 1 },
        { key: 'advertiser', header: 'Advertiser', share: 2, cell: (ad) => ad.advertiser },
        { key: 'size', header: 'Size', width: 150, cell: (ad) => AD_SIZES[ad.size].label },
        { key: 'places', header: 'Where', share: 2, cell: placeNames },
        {
          key: 'dates',
          header: 'Dates',
          width: 220,
          cell: (ad) => formatDateRange(ad.startsOn, ad.endsOn),
        },
        {
          key: 'state',
          header: 'State',
          width: 130,
          cell: (ad) => <Status of={{ label: AD_STATES[ad.state], variant: DOT[ad.state] }} />,
        },
        { key: 'views', header: 'Views', width: 80, cell: (ad) => ad.views },
        { key: 'taps', header: 'Taps', width: 80, cell: (ad) => ad.taps },
      ]}
      form={(ad, close) => <AdForm ad={ad} today={today} close={close} />}
    />
  );
}
