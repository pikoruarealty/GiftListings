import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral';

/**
 * GiftCityDekho theme for Astryx. Astryx components (sheets, dialog, tabs, carousel,
 * fields) wear the same teal as our Tailwind tokens in app/globals.css.
 *
 * Light only: the Stitch design has no dark mode. The app renders <Theme mode="light">.
 * After editing, rebuild:  bun run theme:build
 *
 * Values mirror app/globals.css (`--color-primary` etc.). Keep the two in step.
 */
export const giftTheme = defineTheme({
  name: 'gift',
  extends: neutralTheme,

  // Open Sans, self-hosted by @fontsource-variable/open-sans (imported in app/layout.tsx).
  typography: {
    body: {
      family: 'Open Sans Variable',
      fallbacks: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
    },
    heading: {
      family: 'Open Sans Variable',
      fallbacks: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
    },
  },

  tokens: {
    // Brand
    '--color-accent': '#0E5E6F',
    '--color-on-accent': '#FFFFFF',
    '--color-text-accent': '#0E5E6F',
    '--color-icon-accent': '#0E5E6F',

    // Surfaces and text (match the design's neutrals)
    '--color-background-body': '#F8FAFB',
    '--color-background-surface': '#FFFFFF',
    '--color-background-card': '#FFFFFF',
    '--color-background-muted': '#F2F4F5',
    '--color-text-primary': '#191C1D',
    '--color-text-secondary': '#4A5457',
    '--color-border': '#D5DCE0',
    '--color-border-control': '#70797C',

    // Shape: the design uses 12px element and 16px container corners
    '--radius-element': '12px',
    '--radius-container': '16px',
  },
});
