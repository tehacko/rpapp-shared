import { describe, expect, it } from '@jest/globals';
import {
  parseKioskEntitlementReadinessMode,
  type KioskPublicEntitlementCeiling,
} from './kioskPublicConfig.js';

describe('kioskPublicConfig.lock1.test.ts', () => {
  it('emits tenant mode parse; public ceiling types carry lock-1-applied flags', () => {
    process.env.NODE_ENV = 'test';
    expect(parseKioskEntitlementReadinessMode('TEST')).toBe('TEST');
    expect(parseKioskEntitlementReadinessMode('nope')).toBe('PRODUCTION');
    const ceiling: KioskPublicEntitlementCeiling = {
      revision: 1,
      surfaceKiosk: { entitled: false, allowReads: false, allowWrites: false },
      realtimeDeviceTransport: { entitled: false, allowReads: false, allowWrites: false },
      pickupMirrorMode: false,
      entitlementReadinessMode: 'PRODUCTION',
      accessRevision: 'ar1:live',
      donation: { entitled: false, allowReads: false, allowWrites: false },
      loyaltyProgram: { entitled: false, allowReads: false, allowWrites: false },
      promotionsProgram: { entitled: false, allowReads: false, allowWrites: false },
      productVending: { entitled: false, allowReads: false, allowWrites: false },
      eshopConversion: { entitled: false, allowReads: false, allowWrites: false },
    };
    expect(ceiling.entitlementReadinessMode).toBe('PRODUCTION');
    expect(ceiling.accessRevision).toBe('ar1:live');
    expect(ceiling.productVending?.entitled).toBe(false);
  });
});
