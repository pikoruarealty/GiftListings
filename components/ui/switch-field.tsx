'use client';

import { Switch } from '@astryxdesign/core/Switch';
import './astryx-styles';

/** Yes or no, applied at once. */
export function SwitchField({
  label,
  checked,
  onChange,
  description,
  isLabelHidden = false,
}: {
  /** Where the name is already written beside it. */
  isLabelHidden?: boolean;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  description?: string;
}) {
  return (
    <div className="site-field flex min-h-[44px] items-center">
      <Switch
        label={label}
        isLabelHidden={isLabelHidden}
        description={description}
        value={checked}
        onChange={(v) => onChange(v)}
        labelPosition="start"
        labelSpacing="spread"
        width={isLabelHidden ? undefined : '100%'}
      />
    </div>
  );
}
