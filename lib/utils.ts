import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * tailwind-merge must know our custom type scale (app/globals.css `--text-*`), otherwise it
 * treats `text-label-lg` as a text COLOUR and silently drops it when a colour class
 * like `text-primary` is also present. Keep this list in step with the tokens.
 */
export const TYPE_SCALE = [
  'display',
  'headline-lg',
  'headline-md',
  'title-md',
  'title-lg',
  'title-sm',
  'body-md',
  'body-sm',
  'label-lg',
  'label-md',
  'label-sm',
] as const;

/** Named spacing steps (`--spacing-*`), so `gap-0` really does replace `gap-sm`. */
const SPACING = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'];

const twMerge = extendTailwindMerge({
  extend: {
    theme: { spacing: SPACING },
    classGroups: { 'font-size': [{ text: [...TYPE_SCALE] }] },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
