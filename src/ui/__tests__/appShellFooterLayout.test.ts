import { describe, expect, it } from '@jest/globals';
import { resolveAppShellFooterBottomStyle } from '../appShellFooterLayout.js';

describe('resolveAppShellFooterBottomStyle (HSS01 DELTA AC06 / G-03)', () => {
  it('(a)(b) chrome-var path uses max(chrome, safe-area) so measured/FOUC chrome is not double-counted', () => {
    expect(resolveAppShellFooterBottomStyle('--customer-bottom-chrome')).toEqual({
      bottom:
        'calc(0.25rem + max(var(--customer-bottom-chrome, 0px), env(safe-area-inset-bottom, 0px)))',
    });
    expect(resolveAppShellFooterBottomStyle('--pickup-bottom-chrome')).toEqual({
      bottom:
        'calc(0.25rem + max(var(--pickup-bottom-chrome, 0px), env(safe-area-inset-bottom, 0px)))',
    });
  });

  it('(c) formula still references safe-area when chrome var resolves to 0px (hide-nav)', () => {
    const style = resolveAppShellFooterBottomStyle('--customer-bottom-chrome');
    expect(String(style.bottom)).toContain('env(safe-area-inset-bottom, 0px)');
    expect(String(style.bottom)).toContain('max(');
    // Must not be bare `0.25rem + var(...)` without max/safe-area (pre-G-03 regression).
    expect(String(style.bottom)).not.toBe(
      'calc(0.25rem + var(--customer-bottom-chrome, 0px))',
    );
  });

  it('(d) admin no-var path unchanged (safe-area-only)', () => {
    expect(resolveAppShellFooterBottomStyle()).toEqual({
      bottom: 'max(0.25rem, env(safe-area-inset-bottom, 0px))',
    });
    expect(resolveAppShellFooterBottomStyle('')).toEqual({
      bottom: 'max(0.25rem, env(safe-area-inset-bottom, 0px))',
    });
  });
});
