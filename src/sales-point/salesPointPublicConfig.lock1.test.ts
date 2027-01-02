import { describe, expect, it } from '@jest/globals';
import {
  parseSalesPointEntitlementReadinessMode,
  type SalesPointPublicEntitlementCeiling,
} from './salesPointPublicConfig.js';

describe('salesPointPublicConfig.lock1.test.ts', () => {
  it('parses tenant mode and carries lock-1-applied entitled flags; unknown cannot invent TEST', () => {
    process.env.NODE_ENV = 'test';
    expect(parseSalesPointEntitlementReadinessMode('TEST')).toBe('TEST');
    expect(parseSalesPointEntitlementReadinessMode(undefined)).toBe('PRODUCTION');
    const ceiling: SalesPointPublicEntitlementCeiling = {
      revision: 1,
      surfaceKiosk: { entitled: true, allowReads: true, allowWrites: true },
      realtimeDeviceTransport: { entitled: true, allowReads: true, allowWrites: true },
      pickupMirrorMode: false,
      entitlementReadinessMode: parseSalesPointEntitlementReadinessMode('PRODUCTION'),
      accessRevision: 'ar1:live',
      donation: { entitled: false, allowReads: false, allowWrites: false },
      productVending: { entitled: false, allowReads: false, allowWrites: false },
    };
    expect(ceiling.entitlementReadinessMode).toBe('PRODUCTION');
    expect(ceiling.donation?.entitled).toBe(false);
  });
});
