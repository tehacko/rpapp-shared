import {
  channelNavPresenceFromSalesMethod,
  isTenantSalesMethod,
  salesMethodAllowsEshop,
  salesMethodAllowsPhysical,
  salesMethodKeepsAtLeastOneChannelNav,
  TENANT_SALES_METHOD_IDS,
  TENANT_SALES_METHOD_SET_IDS,
} from '../tenantScopeTypes.js';

describe('TenantSalesMethod helpers', () => {
  it('enumerates UNSET|PHYSICAL|ESHOP|BOTH', () => {
    expect(TENANT_SALES_METHOD_IDS).toEqual(['UNSET', 'PHYSICAL', 'ESHOP', 'BOTH']);
  });

  it('isTenantSalesMethod guards', () => {
    expect(isTenantSalesMethod('PHYSICAL')).toBe(true);
    expect(isTenantSalesMethod('UNSET')).toBe(true);
    expect(isTenantSalesMethod('KIOSK_ONLY')).toBe(false);
  });

  it('treats null|undefined as UNSET for allow helpers', () => {
    expect(salesMethodAllowsPhysical(null)).toBe(false);
    expect(salesMethodAllowsPhysical(undefined)).toBe(false);
    expect(salesMethodAllowsEshop(null)).toBe(false);
    expect(salesMethodAllowsPhysical('PHYSICAL')).toBe(true);
    expect(salesMethodAllowsPhysical('BOTH')).toBe(true);
    expect(salesMethodAllowsEshop('ESHOP')).toBe(true);
    expect(salesMethodAllowsEshop('BOTH')).toBe(true);
    expect(salesMethodAllowsPhysical('ESHOP')).toBe(false);
    expect(salesMethodAllowsEshop('PHYSICAL')).toBe(false);
  });

  it('channel nav presence: UNSET neither; set methods always keep ≥1 limb', () => {
    expect(channelNavPresenceFromSalesMethod('UNSET')).toEqual({
      physical: false,
      eshop: false,
    });
    expect(channelNavPresenceFromSalesMethod(null)).toEqual({
      physical: false,
      eshop: false,
    });
    expect(channelNavPresenceFromSalesMethod('PHYSICAL')).toEqual({
      physical: true,
      eshop: false,
    });
    expect(channelNavPresenceFromSalesMethod('ESHOP')).toEqual({
      physical: false,
      eshop: true,
    });
    expect(channelNavPresenceFromSalesMethod('BOTH')).toEqual({
      physical: true,
      eshop: true,
    });
    expect(salesMethodKeepsAtLeastOneChannelNav('UNSET')).toBe(true);
    for (const method of TENANT_SALES_METHOD_SET_IDS) {
      expect(salesMethodKeepsAtLeastOneChannelNav(method)).toBe(true);
      const presence = channelNavPresenceFromSalesMethod(method);
      expect(presence.physical || presence.eshop).toBe(true);
    }
  });
});
