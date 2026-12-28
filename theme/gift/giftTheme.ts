import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral';

/**
 * GiftCityDekho theme for Astryx. Astryx components (sheets, dialog, tabs, carousel,
 * fields) wear the same cobalt as our Tailwind tokens in app/globals.css.
 *
 * Light only: the Stitch design has no dark mode. The app renders <Theme mode="light">.
 * After editing, rebuild:  bun run theme:build
 *
 * Values mirror app/globals.css (`--color-primary` etc.). Keep the two in step.
 */
export const giftTheme = defineTheme({
  name: 'gift',
  extends: neutralTheme,

  // Figtree, self-hosted by @fontsource-variable/figtree (imported in app/layout.tsx).
  typography: {
    body: {
      family: 'Figtree Variable',
      fallbacks: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
    },
    heading: {
      family: 'Figtree Variable',
      fallbacks: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
    },
  },

  tokens: {
    // Brand
    '--color-accent': '#2B45D4',
    '--color-on-accent': '#FFFFFF',
    '--color-text-accent': '#2B45D4',
    '--color-icon-accent': '#2B45D4',

    // Surfaces and text (match the design's neutrals)
    '--color-background-body': '#FFFFFF',
    '--color-background-surface': '#FFFFFF',
    '--color-background-card': '#FFFFFF',
    '--color-background-muted': '#F4F5F9',
    '--color-text-primary': '#161A2B',
    '--color-text-secondary': '#555C73',
    '--color-border': '#E2E4EE',
    '--color-border-control': '#71778C',

    // Shape: 8px element and 14px container corners
    '--radius-element': '8px',
    '--radius-container': '14px',
  },
});
