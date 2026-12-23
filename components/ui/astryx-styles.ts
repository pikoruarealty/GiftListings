/**
 * Astryx's component stylesheet: most of the site's CSS weight, and only our overlays and
 * form fields use it. Each wrapper in components/ui that renders an Astryx component imports
 * this file, so the styles arrive with the sheet, form or viewer instead of blocking every
 * page. The cascade-layer order is already declared in app/globals.css.
 */
import '@astryxdesign/core/astryx.css';
