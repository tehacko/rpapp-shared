import {
  isTenantSalesMethod,
  salesMethodAllowsEshop,
  salesMethodAllowsPhysical,
  TENANT_SALES_METHOD_IDS,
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
});
