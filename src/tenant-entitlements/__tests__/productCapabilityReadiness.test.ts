import { ENTITLEMENT_BLOCK_KEYS, SIMPLE_ENTITLEMENT_STATES } from '../types.js';
import {
  ALWAYS_ON_PRODUCT_CAPABILITY_IDS,
  NEVER_ACTIVATE_PRODUCT_CAPABILITY_IDS,
  PRODUCT_CAPABILITY_BLOCK_MAP,
  PRODUCT_CAPABILITY_IDS,
  PRODUCT_CAPABILITY_READINESS_EXCLUDED_CHILDREN,
  catalogReadinessDisplayRows,
  catalogReadinessRowsForCapability,
  entitlementBlockKeysForProductCapability,
  isAlwaysOnProductCapability,
  isIndependentlyEditableReadinessBlock,
  isNeverActivateProductCapability,
  productCapabilityDisplayForEntitlementBlock,
  productCapabilityIdForEntitlementBlock,
  readinessExcludedParentCapabilityIdsForEntitlementBlock,
} from '../productCapabilityMap.js';
import { getEntitlementBlockCatalogEntry } from '../catalog.js';
import {
  PRODUCT_CAPABILITY_GRID_CELLS,
  PRODUCT_CAPABILITY_PRODUCTION_GRID,
  PRODUCT_CAPABILITY_SURFACES,
  PRODUCT_CAPABILITY_TEST_MODE_GRID,
  type ProductCapabilitySurface,
  clientAccessDenyKindForProductCapabilityGridCell,
  collapseProductCapabilityGridCell,
  declaredProductCapabilityReadiness,
  evaluateProductCapabilityReadiness,
  getDeclaredProductCapabilityGridCell,
  getProductCapabilityReadiness,
  isPartnerApiNeverActivate,
  isProductCapabilityActivable,
  mergeReadinessCell,
  remapLeftoverReadinessCell,
  resolveBlockProductCapabilityDenyKind,
  simpleEntitlementStateToProductReadiness,
} from '../productCapabilityReadiness.js';
import {
  clampSimpleStatesToProductionEnableAllowed,
  collectDeniedProductionEnablePolicyRows,
  isEntitlementBlockProductionEnableAllowed,
  isEntitlementBlockTestModeEnableAllowed,
  isProductCapabilityProductionEnableAllowed,
  isProductCapabilityTestModeEnableAllowed,
} from '../lock1ReadinessSsot.js';
import type { ProductCapabilityId } from '../productCapabilityMap.js';

function onStatesForCapability(
  capabilityId: ProductCapabilityId,
): Partial<Record<(typeof ENTITLEMENT_BLOCK_KEYS)[number], (typeof SIMPLE_ENTITLEMENT_STATES)[number]>> {
  const states: Partial<
    Record<(typeof ENTITLEMENT_BLOCK_KEYS)[number], (typeof SIMPLE_ENTITLEMENT_STATES)[number]>
  > = {};
  for (const blockKey of entitlementBlockKeysForProductCapability(capabilityId)) {
    states[blockKey] = 'on';
  }
  return states;
}

describe('productCapabilityMap', () => {
  it('maps CAP-01..CAP-14/16..18 onto live ENTITLEMENT_BLOCK_KEYS and CAP-15 to empty', () => {
    const allowed = new Set<string>(ENTITLEMENT_BLOCK_KEYS);
    expect(PRODUCT_CAPABILITY_IDS).toHaveLength(18);
    expect(entitlementBlockKeysForProductCapability('CAP-15')).toEqual([]);
    expect(isNeverActivateProductCapability('CAP-15')).toBe(true);
    expect(isPartnerApiNeverActivate('CAP-15')).toBe(true);
    expect([...NEVER_ACTIVATE_PRODUCT_CAPABILITY_IDS]).toEqual(['CAP-15']);
    expect(isAlwaysOnProductCapability('CAP-16')).toBe(true);
    expect([...ALWAYS_ON_PRODUCT_CAPABILITY_IDS]).toEqual(['CAP-16']);
    for (const capabilityId of PRODUCT_CAPABILITY_IDS) {
      for (const blockKey of PRODUCT_CAPABILITY_BLOCK_MAP[capabilityId]) {
        expect(allowed.has(blockKey)).toBe(true);
        expect(productCapabilityIdForEntitlementBlock(blockKey)).toBe(capabilityId);
      }
    }
  });

  it('attributes every catalog block (mapped, readiness-excluded child, or unattributed)', () => {
    for (const blockKey of ENTITLEMENT_BLOCK_KEYS) {
      const attribution = productCapabilityDisplayForEntitlementBlock(blockKey);
      const excludedParent =
        PRODUCT_CAPABILITY_READINESS_EXCLUDED_CHILDREN[
          blockKey as keyof typeof PRODUCT_CAPABILITY_READINESS_EXCLUDED_CHILDREN
        ];
      if (excludedParent !== undefined) {
        const parentCapabilityId = Array.isArray(excludedParent) ? excludedParent[0] : excludedParent;
        expect(attribution).toEqual({ kind: 'readiness_excluded_child', parentCapabilityId });
        expect(productCapabilityIdForEntitlementBlock(blockKey)).toBeUndefined();
        continue;
      }
      expect(attribution.kind).toBe('mapped');
    }
  });

  it('keeps eshop_stats excluded from CAP-05 AND map and attributed as a CAP-05 child', () => {
    expect(PRODUCT_CAPABILITY_BLOCK_MAP['CAP-05']).toEqual(['sales_point_management', 'eshop']);
    expect(readinessExcludedParentCapabilityIdsForEntitlementBlock('eshop_stats')).toEqual(['CAP-05']);
    expect(
      catalogReadinessRowsForCapability('CAP-05').some((entry) => entry.blockKey === 'eshop_stats'),
    ).toBe(true);
    expect(isIndependentlyEditableReadinessBlock('eshop_stats')).toBe(false);
  });

  it('lists dual-parent notify_* parent ids as both CAP-05 and CAP-06', () => {
    for (const blockKey of ENTITLEMENT_BLOCK_KEYS.filter((key) => key.startsWith('notify_'))) {
      const row = catalogReadinessDisplayRows().find((entry) => entry.blockKey === blockKey);
      expect(row?.parentCapabilityIds).toEqual(['CAP-05', 'CAP-06']);
    }
  });
});

describe('simpleEntitlementStateToProductReadiness', () => {
  it('maps SIMPLE on to READY and every other SIMPLE column to NOT_READY', () => {
    expect(simpleEntitlementStateToProductReadiness('on')).toBe('READY');
    expect(simpleEntitlementStateToProductReadiness('softOffVisible')).toBe('NOT_READY');
    expect(simpleEntitlementStateToProductReadiness('hardOff')).toBe('NOT_READY');
  });
});

describe('closed lock-1 deny-kind is TECHNICAL only', () => {
  it('maps every closed operator cell to TECHNICAL; READINESS is not a remaining wire kind', () => {
    expect(PRODUCT_CAPABILITY_GRID_CELLS).toEqual(['READY', 'NOT_READY', 'n_a']);
    expect(clientAccessDenyKindForProductCapabilityGridCell('NOT_READY')).toBe('TECHNICAL');
    expect(clientAccessDenyKindForProductCapabilityGridCell('n_a')).toBe('TECHNICAL');
    expect(clientAccessDenyKindForProductCapabilityGridCell('PARTIAL')).toBe('TECHNICAL');
    expect(clientAccessDenyKindForProductCapabilityGridCell('TEST')).toBe('TECHNICAL');
  });

  it('resolveBlockProductCapabilityDenyKind: closed donation → TECHNICAL; READY payment_cash → omit', () => {
    expect(
      resolveBlockProductCapabilityDenyKind({
        blockKey: 'donation',
        surface: 'customer',
        mode: 'production',
      }),
    ).toBe('TECHNICAL');
    expect(
      resolveBlockProductCapabilityDenyKind({
        blockKey: 'payment_cash',
        surface: 'customer',
        mode: 'production',
      }),
    ).toBeUndefined();
  });
});

describe('G8 CAP grid collapse', () => {
  it('only READY opens lock 1; PARTIAL, TEST, n_a, and NOT_READY collapse to NOT_READY', () => {
    expect(collapseProductCapabilityGridCell('READY')).toBe('READY');
    expect(collapseProductCapabilityGridCell('PARTIAL')).toBe('NOT_READY');
    expect(collapseProductCapabilityGridCell('TEST')).toBe('NOT_READY');
    expect(collapseProductCapabilityGridCell('n_a')).toBe('NOT_READY');
    expect(collapseProductCapabilityGridCell('NOT_READY')).toBe('NOT_READY');
  });

  it('explicitDevEnable cannot open lock 1 for leftover TEST or NOT_READY', () => {
    expect(collapseProductCapabilityGridCell('TEST', { explicitDevEnable: true })).toBe('NOT_READY');
    expect(collapseProductCapabilityGridCell('NOT_READY', { explicitDevEnable: true })).toBe(
      'NOT_READY',
    );
  });

  it('covers production 18×4 declared cells including CAP-15 NOT_READY all columns', () => {
    for (const capabilityId of PRODUCT_CAPABILITY_IDS) {
      for (const surface of PRODUCT_CAPABILITY_SURFACES) {
        const cell = getDeclaredProductCapabilityGridCell(capabilityId, surface);
        expect(cell).toBe(PRODUCT_CAPABILITY_PRODUCTION_GRID[capabilityId][surface]);
        const readiness = declaredProductCapabilityReadiness(capabilityId, surface);
        if (capabilityId === 'CAP-15') {
          expect(readiness).toBe('NOT_READY');
          continue;
        }
        if (capabilityId === 'CAP-16') {
          expect(readiness).toBe('READY');
          continue;
        }
        expect(readiness).toBe(collapseProductCapabilityGridCell(cell));
      }
    }
  });

  it('covers TEST-tenant 18×4 including CAP-15 NOT_READY all columns', () => {
    for (const capabilityId of PRODUCT_CAPABILITY_IDS) {
      for (const surface of PRODUCT_CAPABILITY_SURFACES) {
        const cell = getDeclaredProductCapabilityGridCell(capabilityId, surface, { mode: 'test' });
        expect(cell).toBe(PRODUCT_CAPABILITY_TEST_MODE_GRID[capabilityId][surface]);
      }
    }
  });

  it('keeps CAP-15 Partner API NOT_READY even when SIMPLE is on and TEST mode is selected', () => {
    for (const surface of PRODUCT_CAPABILITY_SURFACES) {
      expect(
        evaluateProductCapabilityReadiness({
          capabilityId: 'CAP-15',
          surface,
          mode: 'test',
          explicitDevEnable: true,
          simpleStates: { product_vending: 'on' },
        }),
      ).toBe('NOT_READY');
    }
  });

  it('lock 1 does not AND SIMPLE; CAP-13 READY stays READY when SIMPLE is off', () => {
    expect(
      evaluateProductCapabilityReadiness({
        capabilityId: 'CAP-13',
        surface: 'admin_staff_ops',
        simpleStates: { payment_cash: 'softOffVisible' },
      }),
    ).toBe('READY');
    expect(
      evaluateProductCapabilityReadiness({
        capabilityId: 'CAP-02',
        surface: 'admin_staff_ops',
        simpleStates: onStatesForCapability('CAP-02'),
      }),
    ).toBe('NOT_READY');
  });

  it('CAP-10 PRODUCTION is NOT_READY; TEST tenant grid is READY', () => {
    expect(declaredProductCapabilityReadiness('CAP-10', 'customer_mobile_shop')).toBe('NOT_READY');
    expect(
      declaredProductCapabilityReadiness('CAP-10', 'customer_mobile_shop', { mode: 'test' }),
    ).toBe('READY');
    expect(
      declaredProductCapabilityReadiness('CAP-10', 'customer_mobile_shop', {
        explicitDevEnable: true,
      }),
    ).toBe('NOT_READY');
  });

  it('freezes the 19 n_a cells on PRODUCTION and TEST grids', () => {
    const frozen: ReadonlyArray<readonly [string, ProductCapabilitySurface]> = [
      ['CAP-02', 'pickup_staff_ops'],
      ['CAP-03', 'kiosk_kiosk_device'],
      ['CAP-03', 'pickup_staff_ops'],
      ['CAP-04', 'pickup_staff_ops'],
      ['CAP-05', 'pickup_staff_ops'],
      ['CAP-06', 'kiosk_kiosk_device'],
      ['CAP-06', 'customer_mobile_shop'],
      ['CAP-08', 'pickup_staff_ops'],
      ['CAP-09', 'kiosk_kiosk_device'],
      ['CAP-09', 'customer_mobile_shop'],
      ['CAP-09', 'pickup_staff_ops'],
      ['CAP-10', 'kiosk_kiosk_device'],
      ['CAP-10', 'pickup_staff_ops'],
      ['CAP-11', 'kiosk_kiosk_device'],
      ['CAP-11', 'customer_mobile_shop'],
      ['CAP-11', 'pickup_staff_ops'],
      ['CAP-12', 'kiosk_kiosk_device'],
      ['CAP-12', 'customer_mobile_shop'],
      ['CAP-12', 'pickup_staff_ops'],
    ];
    expect(frozen).toHaveLength(19);
    const frozenKeys = new Set(frozen.map(([capabilityId, surface]) => `${capabilityId}:${surface}`));
    for (const [capabilityId, surface] of frozen) {
      expect(
        getDeclaredProductCapabilityGridCell(
          capabilityId as (typeof PRODUCT_CAPABILITY_IDS)[number],
          surface,
        ),
      ).toBe('n_a');
      expect(
        getDeclaredProductCapabilityGridCell(
          capabilityId as (typeof PRODUCT_CAPABILITY_IDS)[number],
          surface,
          { mode: 'test' },
        ),
      ).toBe('n_a');
    }
    for (const gridMode of ['production', 'test'] as const) {
      const extraNa: string[] = [];
      for (const capabilityId of PRODUCT_CAPABILITY_IDS) {
        for (const surface of PRODUCT_CAPABILITY_SURFACES) {
          const cell = getDeclaredProductCapabilityGridCell(capabilityId, surface, { mode: gridMode });
          const key = `${capabilityId}:${surface}`;
          if (cell === 'n_a' && !frozenKeys.has(key)) {
            extraNa.push(key);
          }
        }
      }
      expect(extraNa).toEqual([]);
    }
  });

  it('CAP-05 pickup is n_a on production and TEST grids; declared CAP-01 pickup stays NOT_READY', () => {
    expect(getDeclaredProductCapabilityGridCell('CAP-05', 'pickup_staff_ops')).toBe('n_a');
    expect(
      getDeclaredProductCapabilityGridCell('CAP-05', 'pickup_staff_ops', { mode: 'test' }),
    ).toBe('n_a');
    expect(declaredProductCapabilityReadiness('CAP-05', 'pickup')).toBe('NOT_READY');
    expect(isProductCapabilityActivable({ capabilityId: 'CAP-05', surface: 'pickup' })).toBe(false);
    expect(isProductCapabilityActivable({ capabilityId: 'CAP-01', surface: 'pickup' })).toBe(false);
  });

  it('maps G8 Kind blocks (CAP-03 customer surface, CAP-05 sales points, CAP-15 empty)', () => {
    expect(entitlementBlockKeysForProductCapability('CAP-05')).toEqual([
      'sales_point_management',
      'eshop',
    ]);
    expect(ENTITLEMENT_BLOCK_KEYS).toHaveLength(71);
    expect(isProductCapabilityActivable({ capabilityId: 'CAP-15', surface: 'admin' })).toBe(false);
  });

  it.each([
    { name: 'production CAP-02 admin NOT_READY deny', capabilityId: 'CAP-02' as const, surface: 'admin' as const, mode: 'production' as const, expected: false },
    { name: 'production CAP-01 admin READY allow', capabilityId: 'CAP-01' as const, surface: 'admin' as const, mode: 'production' as const, expected: true },
    { name: 'production CAP-10 admin NOT_READY deny', capabilityId: 'CAP-10' as const, surface: 'admin' as const, mode: 'production' as const, expected: false },
    { name: 'production CAP-09 admin NOT_READY deny', capabilityId: 'CAP-09' as const, surface: 'admin' as const, mode: 'production' as const, expected: false },
    { name: 'TEST CAP-10 admin READY allow', capabilityId: 'CAP-10' as const, surface: 'admin' as const, mode: 'test' as const, expected: true },
  ])('isProductCapabilityActivable $name', ({ capabilityId, surface, mode, expected }) => {
    expect(isProductCapabilityActivable({ capabilityId, surface, mode })).toBe(expected);
  });
});

describe('G8 closed production persist ENABLE deny', () => {
  it('CAP-15 and PRODUCTION NOT_READY admin cells never persist ENABLE', () => {
    expect(isProductCapabilityProductionEnableAllowed('CAP-15')).toBe(false);
    expect(isProductCapabilityProductionEnableAllowed('CAP-10')).toBe(false);
    expect(isProductCapabilityProductionEnableAllowed('CAP-02')).toBe(false);
    expect(isEntitlementBlockProductionEnableAllowed('tenant_brand_kit')).toBe(false);
    expect(isEntitlementBlockProductionEnableAllowed('donation')).toBe(false);
    expect(clampSimpleStatesToProductionEnableAllowed({ donation: 'on' }).donation).toBe('off');
    expect(
      collectDeniedProductionEnablePolicyRows([
        { blockKey: 'tenant_brand_kit', runtimeMode: 'ALWAYS_ON' },
      ]),
    ).toHaveLength(1);
  });

  it('READY admin_staff_ops capabilities still allow persist ENABLE', () => {
    expect(isProductCapabilityProductionEnableAllowed('CAP-01')).toBe(true);
    expect(isEntitlementBlockProductionEnableAllowed('catalog_administration')).toBe(true);
  });

  it('CORE cannot bypass lock 1 for ENABLE', () => {
    expect(getEntitlementBlockCatalogEntry('transactions').blockClass).toBe('CORE_REQUIRED');
    expect(isEntitlementBlockProductionEnableAllowed('transactions')).toBe(true);
  });
});

describe('TEST tenant ENABLE helpers use TEST grid × tenant mode', () => {
  it('allows CAP-10 TEST-grid READY on admin_staff_ops and keeps PRODUCTION closed', () => {
    expect(isProductCapabilityProductionEnableAllowed('CAP-10')).toBe(false);
    expect(isProductCapabilityTestModeEnableAllowed('CAP-10')).toBe(true);
    expect(isEntitlementBlockTestModeEnableAllowed('tenant_brand_kit')).toBe(true);
  });

  it('rejects CAP-15 and CAP-02 in both modes', () => {
    expect(isProductCapabilityTestModeEnableAllowed('CAP-15')).toBe(false);
    expect(isEntitlementBlockTestModeEnableAllowed('donation')).toBe(false);
  });
});

describe('leftover PARTIAL/TEST remap', () => {
  it('maps leftover PARTIAL to NOT_READY and leftover TEST using table H', () => {
    expect(
      remapLeftoverReadinessCell({
        cell: 'PARTIAL',
        capabilityKey: 'CAP-02',
        surface: 'admin_staff_ops',
        mode: 'production',
      }),
    ).toBe('NOT_READY');
    expect(
      remapLeftoverReadinessCell({
        cell: 'TEST',
        capabilityKey: 'CAP-10',
        surface: 'admin_staff_ops',
        mode: 'production',
      }),
    ).toBe('NOT_READY');
    expect(
      remapLeftoverReadinessCell({
        cell: 'TEST',
        capabilityKey: 'CAP-10',
        surface: 'admin_staff_ops',
        mode: 'test',
      }),
    ).toBe('READY');
  });
});

describe('mergeReadinessCell (platform override + CAP-15/n_a reject)', () => {
  it('applies override onto a mutable declared cell', () => {
    expect(
      mergeReadinessCell({ capabilityId: 'CAP-01', declared: 'NOT_READY', override: 'READY' }),
    ).toEqual({ ok: true, cell: 'READY' });
  });

  it('threads override into getProductCapabilityReadiness / isProductCapabilityActivable', () => {
    expect(
      isProductCapabilityActivable({ capabilityId: 'CAP-02', surface: 'admin', mode: 'production' }),
    ).toBe(false);
    expect(
      getProductCapabilityReadiness({
        capabilityId: 'CAP-02',
        surface: 'admin',
        mode: 'production',
        override: 'READY',
      }),
    ).toBe('READY');
  });

  it('rejects CAP-15 overrides away from NOT_READY', () => {
    expect(
      mergeReadinessCell({ capabilityId: 'CAP-15', declared: 'NOT_READY', override: 'READY' }),
    ).toEqual({ ok: false, reason: 'CAP_15_NEVER_ACTIVATE', cell: 'NOT_READY' });
  });

  it('rejects CAP-16 overrides away from READY (always-on)', () => {
    expect(
      mergeReadinessCell({ capabilityId: 'CAP-16', declared: 'READY', override: 'NOT_READY' }),
    ).toEqual({ ok: false, reason: 'CAP_ALWAYS_ON', cell: 'READY' });
  });

  it('rejects overrides of declared n_a cells', () => {
    expect(
      mergeReadinessCell({
        capabilityId: 'CAP-05',
        declared: 'n_a',
        override: 'READY',
        surface: 'pickup_staff_ops',
      }),
    ).toEqual({ ok: false, reason: 'N_A_IMMUTABLE', cell: 'n_a' });
  });
});
