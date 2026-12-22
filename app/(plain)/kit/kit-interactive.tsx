'use client';

// MOCK-DATA: sample content for the UI kit page. Remove before launch.

import { useState } from 'react';
import { AreaUnitToggle } from '@/components/ui/area-unit-toggle';
import { Button } from '@/components/ui/button';
import { Chip, ChipRow } from '@/components/ui/chip';
import { CheckboxField, PhoneField, TextField, phoneError } from '@/components/ui/fields';
import { Sheet } from '@/components/ui/sheet';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { CONSENT } from '@/lib/config/consent';
import { isValidIndianMobile } from '@/lib/format';
import type { Mode } from '@/data/types';

export function KitInteractive() {
  const [mode, setMode] = useState<Mode>('residential');
  const [chips, setChips] = useState<string[]>(['3 BHK']);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false); // consent is NEVER pre-ticked
  const valid = name.trim().length > 1 && isValidIndianMobile(phone) && consent;

  return (
    <div className="flex flex-col gap-lg">
      <SegmentedControl<Mode>
        label="Mode"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'residential', label: 'Residential' },
          { value: 'commercial', label: 'Commercial' },
        ]}
      />
      <AreaUnitToggle className="self-start" />
      <ChipRow>
        {['2 BHK', '3 BHK', '4 BHK', 'Ready to move'].map((c) => (
          <Chip
            key={c}
            selected={chips.includes(c)}
            onClick={() =>
              setChips((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c]))
            }
          >
            {c}
          </Chip>
        ))}
      </ChipRow>
      <Button onClick={() => setOpen(true)} className="self-start">
        Open sheet
      </Button>

      <Sheet
        isOpen={open}
        onOpenChange={setOpen}
        title="Get price details"
        subtitle="Sample form for review"
      >
        <div className="flex flex-col gap-lg">
          <TextField label="Name" value={name} onChange={setName} autoComplete="name" isRequired />
          <PhoneField
            value={phone}
            onChange={setPhone}
            error={phoneError(phone, phone.length > 0)}
          />
          <CheckboxField
            label={CONSENT.enquiryCheckbox}
            checked={consent}
            onChange={setConsent}
            description={CONSENT.dataUseNote}
          />
          <Button fullWidth size="lg" disabled={!valid}>
            Continue
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
