import type { CSSProperties } from 'react';

export const DEFAULT_APP_COPYRIGHT_TEXT = '2026 © kupaber.cz';

/**
 * Place copyright/version just above shell bottom chrome.
 *
 * When `bottomChromeVar` is set (customer / pickup), use:
 *   `calc(0.25rem + max(var(--chrome, 0px), env(safe-area-inset-bottom, 0px)))`
 *
 * - Chrome already embeds safe-area (measured nav height, or FOUC
 *   `4.75rem + env(safe-area-inset-bottom)`): `max(chrome, safe-area) === chrome`
 *   → no double-counting (HSS01 DELTA AC06).
 * - Chrome is `0px` (hide-nav / non-compact): `max(0px, safe-area) === safe-area`
 *   → stamp still clears the home-indicator inset (G-03).
 *
 * Admin (no var) keeps safe-area-only anchoring at the viewport bottom.
 */
export function resolveAppShellFooterBottomStyle(bottomChromeVar?: string): CSSProperties {
  if (bottomChromeVar !== undefined && bottomChromeVar.length > 0) {
    return {
      bottom: `calc(0.25rem + max(var(${bottomChromeVar}, 0px), env(safe-area-inset-bottom, 0px)))`,
    };
  }
  return {
    bottom: 'max(0.25rem, env(safe-area-inset-bottom, 0px))',
  };
}
