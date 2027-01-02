import {
  declaredProductCapabilityReadiness,
  getDeclaredProductCapabilityGridCell,
  isProductCapabilityActivable,
} from '../productCapabilityReadiness.js';
import { isReadinessLockOpen, resolveEffectiveReadinessCell } from '../lock1ReadinessSsot.js';

describe('G3 CAP-05 pickup n_a freeze', () => {
  it('declares CAP-05 pickup n_a on production and TEST grids', () => {
    expect(getDeclaredProductCapabilityGridCell('CAP-05', 'pickup_staff_ops')).toBe('n_a');
    expect(
      getDeclaredProductCapabilityGridCell('CAP-05', 'pickup_staff_ops', { mode: 'test' }),
    ).toBe('n_a');
    expect(declaredProductCapabilityReadiness('CAP-05', 'pickup')).toBe('NOT_READY');
    expect(isProductCapabilityActivable({ capabilityId: 'CAP-05', surface: 'pickup' })).toBe(false);
    expect(isProductCapabilityActivable({ capabilityId: 'CAP-01', surface: 'pickup' })).toBe(false);
  });

  it('closes pack eshop and product_vending on pickup while CAP-05 stays n_a', () => {
    expect(
      resolveEffectiveReadinessCell({
        capabilityId: 'CAP-05',
        surface: 'pickup_staff_ops',
        mode: 'production',
      }),
    ).toBe('n_a');
    expect(
      isReadinessLockOpen({
        blockKey: 'eshop',
        surface: 'pickup_staff_ops',
        mode: 'production',
      }),
    ).toBe(false);
    expect(
      isReadinessLockOpen({
        blockKey: 'product_vending',
        surface: 'pickup_staff_ops',
        mode: 'production',
      }),
    ).toBe(false);
    expect(
      isReadinessLockOpen({
        blockKey: 'eshop',
        surface: 'pickup_staff_ops',
        mode: 'test',
      }),
    ).toBe(false);
  });
});
