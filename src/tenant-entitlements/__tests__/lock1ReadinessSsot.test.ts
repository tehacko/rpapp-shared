import {
  isReadinessLockOpen,
  lookupOverrideFromRows,
  resolveEffectiveReadinessCell,
} from '../lock1ReadinessSsot.js';
import { isLock1ParentActive } from '../catalogParentSatisfaction.js';
import { isReadinessExcludedChildParentCapLockOpen } from '../productCapabilityMap.js';
import { evaluateProductCapabilityReadiness } from '../productCapabilityReadiness.js';

describe('lock-1 SSOT (GR-04 / GR-25)', () => {
  it('child READY override cannot beat parent CAP NOT_READY', () => {
    const lookupOverride = lookupOverrideFromRows([
      {
        capabilityKey: 'donation',
        surface: 'admin_staff_ops',
        gridMode: 'PRODUCTION',
        readinessCell: 'READY',
      },
    ]);
    expect(
      resolveEffectiveReadinessCell({
        blockKey: 'donation',
        surface: 'admin_staff_ops',
        mode: 'production',
        lookupOverride,
      }),
    ).toBe('NOT_READY');
  });

  it('required catalog parent NOT_READY closes the child', () => {
    const lookupOverride = lookupOverrideFromRows([
      {
        capabilityKey: 'analytics',
        surface: 'admin_staff_ops',
        gridMode: 'PRODUCTION',
        readinessCell: 'NOT_READY',
      },
    ]);
    expect(
      isReadinessLockOpen({
        blockKey: 'marketing_qr_console',
        surface: 'admin_staff_ops',
        mode: 'production',
        lookupOverride,
      }),
    ).toBe(false);
  });

  it('closing CORE parent sales_point_management at lock 1 closes product_vending', () => {
    const lookupOverride = lookupOverrideFromRows([
      {
        capabilityKey: 'sales_point_management',
        surface: 'admin_staff_ops',
        gridMode: 'PRODUCTION',
        readinessCell: 'NOT_READY',
      },
    ]);
    expect(
      isLock1ParentActive('sales_point_management', () => false),
    ).toBe(false);
    expect(
      isReadinessLockOpen({
        blockKey: 'product_vending',
        surface: 'admin_staff_ops',
        mode: 'production',
        lookupOverride,
      }),
    ).toBe(false);
  });

  it('OR one-parent close does not close notify_email while the other parent stays READY', () => {
    const lookupOverride = lookupOverrideFromRows([
      {
        capabilityKey: 'CAP-05',
        surface: 'admin_staff_ops',
        gridMode: 'PRODUCTION',
        readinessCell: 'NOT_READY',
      },
    ]);
    expect(
      isReadinessLockOpen({
        blockKey: 'notify_email',
        surface: 'admin_staff_ops',
        mode: 'production',
        lookupOverride,
      }),
    ).toBe(true);
    expect(
      isReadinessExcludedChildParentCapLockOpen('notify_email', (id) => id === 'CAP-06'),
    ).toBe(true);
  });

  it('closing both dual parents closes notify_email', () => {
    const lookupOverride = lookupOverrideFromRows([
      {
        capabilityKey: 'CAP-05',
        surface: 'admin_staff_ops',
        gridMode: 'PRODUCTION',
        readinessCell: 'NOT_READY',
      },
      {
        capabilityKey: 'CAP-06',
        surface: 'admin_staff_ops',
        gridMode: 'PRODUCTION',
        readinessCell: 'NOT_READY',
      },
    ]);
    expect(
      isReadinessLockOpen({
        blockKey: 'notify_email',
        surface: 'admin_staff_ops',
        mode: 'production',
        lookupOverride,
      }),
    ).toBe(false);
  });

  it('eshop_stats inherits CAP-05 close', () => {
    const lookupOverride = lookupOverrideFromRows([
      {
        capabilityKey: 'CAP-05',
        surface: 'admin_staff_ops',
        gridMode: 'PRODUCTION',
        readinessCell: 'NOT_READY',
      },
    ]);
    expect(
      isReadinessLockOpen({
        blockKey: 'eshop_stats',
        surface: 'admin_staff_ops',
        mode: 'production',
        lookupOverride,
      }),
    ).toBe(false);
  });

  it('pickup CAP-05 n_a closes eshop; CAP-01 READY cannot reopen vending or promotions', () => {
    expect(
      resolveEffectiveReadinessCell({
        capabilityId: 'CAP-05',
        surface: 'pickup_staff_ops',
        mode: 'production',
      }),
    ).toBe('n_a');
    expect(
      resolveEffectiveReadinessCell({
        capabilityId: 'CAP-01',
        surface: 'pickup_staff_ops',
        mode: 'production',
      }),
    ).toBe('NOT_READY');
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
        blockKey: 'promotions_program',
        surface: 'pickup_staff_ops',
        mode: 'production',
      }),
    ).toBe(false);
    const lookupOverride = lookupOverrideFromRows([
      {
        capabilityKey: 'CAP-01',
        surface: 'pickup_staff_ops',
        gridMode: 'PRODUCTION',
        readinessCell: 'READY',
      },
    ]);
    expect(
      isReadinessLockOpen({
        blockKey: 'product_vending',
        surface: 'pickup_staff_ops',
        mode: 'production',
        lookupOverride,
      }),
    ).toBe(false);
    expect(
      isReadinessLockOpen({
        blockKey: 'promotions_program',
        surface: 'pickup_staff_ops',
        mode: 'production',
        lookupOverride,
      }),
    ).toBe(false);
    const cap05ReadyOverride = lookupOverrideFromRows([
      {
        capabilityKey: 'CAP-05',
        surface: 'pickup_staff_ops',
        gridMode: 'PRODUCTION',
        readinessCell: 'READY',
      },
    ]);
    expect(
      resolveEffectiveReadinessCell({
        capabilityId: 'CAP-05',
        surface: 'pickup_staff_ops',
        mode: 'production',
        lookupOverride: cap05ReadyOverride,
      }),
    ).toBe('n_a');
    expect(
      isReadinessLockOpen({
        blockKey: 'eshop',
        surface: 'pickup_staff_ops',
        mode: 'production',
        lookupOverride: cap05ReadyOverride,
      }),
    ).toBe(false);
  });

  it('TEST pickup CAP-05 n_a keeps eshop and product_vending closed', () => {
    expect(
      resolveEffectiveReadinessCell({
        capabilityId: 'CAP-05',
        surface: 'pickup_staff_ops',
        mode: 'test',
      }),
    ).toBe('n_a');
    expect(
      isReadinessLockOpen({
        blockKey: 'eshop',
        surface: 'pickup_staff_ops',
        mode: 'test',
      }),
    ).toBe(false);
    expect(
      isReadinessLockOpen({
        blockKey: 'product_vending',
        surface: 'pickup_staff_ops',
        mode: 'test',
      }),
    ).toBe(false);
  });

  it('SIMPLE off is lock 3, not lock 1', () => {
    expect(
      evaluateProductCapabilityReadiness({
        capabilityId: 'CAP-13',
        surface: 'admin_staff_ops',
        mode: 'production',
        simpleStates: { payment_cash: 'off' },
      }),
    ).toBe('READY');
  });

  it('n_a hide/fail-close: CAP-06 customer stays closed', () => {
    expect(
      resolveEffectiveReadinessCell({
        blockKey: 'staff_pickup_scan',
        surface: 'customer_mobile_shop',
        mode: 'production',
      }),
    ).not.toBe('READY');
  });

  it('pickup CAP-06 READY keeps OPI/fulfillment_queue open despite n_a surface parents', () => {
    expect(
      isReadinessLockOpen({
        blockKey: 'order_pickup_infrastructure',
        surface: 'pickup_staff_ops',
        mode: 'production',
      }),
    ).toBe(true);
    expect(
      isReadinessLockOpen({
        blockKey: 'fulfillment_queue',
        surface: 'pickup_staff_ops',
        mode: 'production',
      }),
    ).toBe(true);
  });

  it('customer CAP-06 n_a still DAG-closes scheduled_pickup', () => {
    expect(
      isReadinessLockOpen({
        blockKey: 'scheduled_pickup',
        surface: 'customer_mobile_shop',
        mode: 'production',
      }),
    ).toBe(false);
  });
});
