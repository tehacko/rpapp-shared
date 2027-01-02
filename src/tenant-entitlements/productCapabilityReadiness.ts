/**
 * Product-capability readiness (FR-03 / I-01).
 *
 * Catalog is 71 entitlement blocks at catalogVersion 19.
 * SIMPLE on/softOffVisible/softOffHidden/off/hardOff collapse to READY vs NOT_READY
 * at lock 3; lock 1 does not AND SIMPLE.
 * Declared 19 n_a cells sit on the plan G8 production / TEST tenant mode grids.
 * Allowed operator cells: READY | NOT_READY | n_a.
 * PARTIAL, TEST cells, and READINESS deny-kind are not current law.
 * CAP-15 Partner API is always NOT_READY (never-activate) on every surface.
 * CAP-16 Platform foundation is always READY (non-cancellable kernel) on every surface.
 * CAP-17 / CAP-18 default READY; readiness remains editable (not runtime-kernel).
 *
 * NEVER import admin-app or up-backend into this module.
 */
import type { SimpleEntitlementState } from './types.js';
import {
  isAlwaysOnProductCapability,
  isNeverActivateProductCapability,
  isProductCapabilityId,
  productCapabilityIdForEntitlementBlock,
  readinessExcludedParentCapabilityIdsForEntitlementBlock,
  type ProductCapabilityId,
} from './productCapabilityMap.js';
import { isEntitlementBlockKey } from './catalog.js';
import type { EntitlementBlockKey } from './types.js';
export const PRODUCT_CAPABILITY_SURFACES = [
    'admin_staff_ops',
    'kiosk_kiosk_device',
    'customer_mobile_shop',
    'pickup_staff_ops',
] as const;
export type ProductCapabilitySurface = (typeof PRODUCT_CAPABILITY_SURFACES)[number];
/** Short aliases matching G8 column order (admin / kiosk / customer / pickup). */
export const PRODUCT_READINESS_SURFACES = ['admin', 'kiosk', 'customer', 'pickup'] as const;
export type ProductReadinessSurface = (typeof PRODUCT_READINESS_SURFACES)[number];
export type ProductReadinessMode = 'production' | 'test';
/** Operator cells after PARTIAL→NOT_READY merge and TEST table H remap. */
export const PRODUCT_CAPABILITY_GRID_CELLS = ['READY', 'NOT_READY', 'n_a'] as const;
export type ProductCapabilityGridCell = (typeof PRODUCT_CAPABILITY_GRID_CELLS)[number];
export type ProductCapabilityReadiness = 'READY' | 'NOT_READY';
export type ProductCapabilityReadinessState = ProductCapabilityGridCell;
type ProductCapabilityGridRow = Record<ProductCapabilitySurface, ProductCapabilityGridCell>;
/** Deprecated Prisma enum leftovers. Never remaining operator cells. */
export const DEPRECATED_PRODUCT_CAPABILITY_GRID_CELLS = ['PARTIAL', 'TEST'] as const;
export type DeprecatedProductCapabilityGridCell = (typeof DEPRECATED_PRODUCT_CAPABILITY_GRID_CELLS)[number];
export const READINESS_WRITE_REJECT_RECOVERY = 'PARTIAL was merged into NOT_READY. TEST was remapped. Save READY or NOT_READY.';
const SHORT_TO_PLAN_SURFACE: Record<ProductReadinessSurface, ProductCapabilitySurface> = {
    admin: 'admin_staff_ops',
    kiosk: 'kiosk_kiosk_device',
    customer: 'customer_mobile_shop',
    pickup: 'pickup_staff_ops',
};
export function normalizeProductCapabilitySurface(surface: ProductCapabilitySurface | ProductReadinessSurface): ProductCapabilitySurface {
    if (surface === 'admin' || surface === 'kiosk' || surface === 'customer' || surface === 'pickup') {
        return SHORT_TO_PLAN_SURFACE[surface];
    }
    return surface;
}
export function isProductCapabilityGridCell(value: unknown): value is ProductCapabilityGridCell {
    return (typeof value === 'string' &&
        (PRODUCT_CAPABILITY_GRID_CELLS as readonly string[]).includes(value));
}
export function isDeprecatedProductCapabilityGridCell(value: unknown): value is DeprecatedProductCapabilityGridCell {
    return value === 'PARTIAL' || value === 'TEST';
}
/** Plan G8 production 18×4 after table I / table H remap. */
export const PRODUCT_CAPABILITY_PRODUCTION_GRID = {
    'CAP-01': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'READY',
        customer_mobile_shop: 'READY',
        pickup_staff_ops: 'NOT_READY',
    },
    'CAP-02': {
        admin_staff_ops: 'NOT_READY',
        kiosk_kiosk_device: 'NOT_READY',
        customer_mobile_shop: 'NOT_READY',
        pickup_staff_ops: 'n_a',
    },
    'CAP-03': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'n_a',
        customer_mobile_shop: 'READY',
        pickup_staff_ops: 'n_a',
    },
    'CAP-04': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'READY',
        customer_mobile_shop: 'READY',
        pickup_staff_ops: 'n_a',
    },
    'CAP-05': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'READY',
        customer_mobile_shop: 'READY',
        pickup_staff_ops: 'n_a',
    },
    'CAP-06': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'n_a',
        customer_mobile_shop: 'n_a',
        pickup_staff_ops: 'READY',
    },
    'CAP-07': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'NOT_READY',
        customer_mobile_shop: 'NOT_READY',
        pickup_staff_ops: 'NOT_READY',
    },
    'CAP-08': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'READY',
        customer_mobile_shop: 'READY',
        pickup_staff_ops: 'n_a',
    },
    'CAP-09': {
        admin_staff_ops: 'NOT_READY',
        kiosk_kiosk_device: 'n_a',
        customer_mobile_shop: 'n_a',
        pickup_staff_ops: 'n_a',
    },
    'CAP-10': {
        admin_staff_ops: 'NOT_READY',
        kiosk_kiosk_device: 'n_a',
        customer_mobile_shop: 'NOT_READY',
        pickup_staff_ops: 'n_a',
    },
    'CAP-11': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'n_a',
        customer_mobile_shop: 'n_a',
        pickup_staff_ops: 'n_a',
    },
    'CAP-12': {
        admin_staff_ops: 'NOT_READY',
        kiosk_kiosk_device: 'n_a',
        customer_mobile_shop: 'n_a',
        pickup_staff_ops: 'n_a',
    },
    'CAP-13': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'READY',
        customer_mobile_shop: 'READY',
        pickup_staff_ops: 'READY',
    },
    'CAP-14': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'READY',
        customer_mobile_shop: 'READY',
        pickup_staff_ops: 'READY',
    },
    'CAP-15': {
        admin_staff_ops: 'NOT_READY',
        kiosk_kiosk_device: 'NOT_READY',
        customer_mobile_shop: 'NOT_READY',
        pickup_staff_ops: 'NOT_READY',
    },
    'CAP-16': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'READY',
        customer_mobile_shop: 'READY',
        pickup_staff_ops: 'READY',
    },
    'CAP-17': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'READY',
        customer_mobile_shop: 'READY',
        pickup_staff_ops: 'READY',
    },
    'CAP-18': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'READY',
        customer_mobile_shop: 'READY',
        pickup_staff_ops: 'READY',
    },
} as const satisfies Record<ProductCapabilityId, ProductCapabilityGridRow>;
/** Plan G8 TEST-tenant 19×4 after table I / table H remap. */
export const PRODUCT_CAPABILITY_TEST_MODE_GRID = {
    'CAP-01': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'READY',
        customer_mobile_shop: 'READY',
        pickup_staff_ops: 'NOT_READY',
    },
    'CAP-02': {
        admin_staff_ops: 'NOT_READY',
        kiosk_kiosk_device: 'NOT_READY',
        customer_mobile_shop: 'NOT_READY',
        pickup_staff_ops: 'n_a',
    },
    'CAP-03': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'n_a',
        customer_mobile_shop: 'READY',
        pickup_staff_ops: 'n_a',
    },
    'CAP-04': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'READY',
        customer_mobile_shop: 'READY',
        pickup_staff_ops: 'n_a',
    },
    'CAP-05': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'READY',
        customer_mobile_shop: 'READY',
        pickup_staff_ops: 'n_a',
    },
    'CAP-06': {
        admin_staff_ops: 'NOT_READY',
        kiosk_kiosk_device: 'n_a',
        customer_mobile_shop: 'n_a',
        pickup_staff_ops: 'NOT_READY',
    },
    'CAP-07': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'NOT_READY',
        customer_mobile_shop: 'NOT_READY',
        pickup_staff_ops: 'NOT_READY',
    },
    'CAP-08': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'READY',
        customer_mobile_shop: 'READY',
        pickup_staff_ops: 'n_a',
    },
    'CAP-09': {
        admin_staff_ops: 'NOT_READY',
        kiosk_kiosk_device: 'n_a',
        customer_mobile_shop: 'n_a',
        pickup_staff_ops: 'n_a',
    },
    'CAP-10': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'n_a',
        customer_mobile_shop: 'READY',
        pickup_staff_ops: 'n_a',
    },
    'CAP-11': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'n_a',
        customer_mobile_shop: 'n_a',
        pickup_staff_ops: 'n_a',
    },
    'CAP-12': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'n_a',
        customer_mobile_shop: 'n_a',
        pickup_staff_ops: 'n_a',
    },
    'CAP-13': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'READY',
        customer_mobile_shop: 'READY',
        pickup_staff_ops: 'READY',
    },
    'CAP-14': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'READY',
        customer_mobile_shop: 'READY',
        pickup_staff_ops: 'READY',
    },
    'CAP-15': {
        admin_staff_ops: 'NOT_READY',
        kiosk_kiosk_device: 'NOT_READY',
        customer_mobile_shop: 'NOT_READY',
        pickup_staff_ops: 'NOT_READY',
    },
    'CAP-16': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'READY',
        customer_mobile_shop: 'READY',
        pickup_staff_ops: 'READY',
    },
    'CAP-17': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'READY',
        customer_mobile_shop: 'READY',
        pickup_staff_ops: 'READY',
    },
    'CAP-18': {
        admin_staff_ops: 'READY',
        kiosk_kiosk_device: 'READY',
        customer_mobile_shop: 'READY',
        pickup_staff_ops: 'READY',
    },
} as const satisfies Record<ProductCapabilityId, ProductCapabilityGridRow>;
export function simpleEntitlementStateToProductReadiness(state: SimpleEntitlementState): ProductCapabilityReadiness {
    return state === 'on' ? 'READY' : 'NOT_READY';
}
/**
 * Collapse an operator cell. Only READY opens lock 1.
 * n_a and NOT_READY are the same closed state.
 * explicitDevEnable cannot open lock 1.
 */
export function collapseProductCapabilityGridCell(cell: ProductCapabilityGridCell | DeprecatedProductCapabilityGridCell | string, _options?: { readonly explicitDevEnable?: boolean }): ProductCapabilityReadiness {
    if (cell === 'READY') {
        return 'READY';
    }
    return 'NOT_READY';
}
/**
 * Tenant mode comes from snapshot entitlementReadinessMode.
 * explicitDevEnable / NODE_ENV never select the grid.
 */
export function resolveProductReadinessMode(_explicitDevEnable?: boolean, mode?: ProductReadinessMode): ProductReadinessMode {
    if (mode === 'test' || mode === 'production') {
        return mode;
    }
    return 'production';
}
function declaredGridForMode(
    mode: ProductReadinessMode,
): Record<ProductCapabilityId, ProductCapabilityGridRow> {
    return mode === 'test' ? PRODUCT_CAPABILITY_TEST_MODE_GRID : PRODUCT_CAPABILITY_PRODUCTION_GRID;
}
/**
 * Leftover PARTIAL → NOT_READY. Leftover TEST → table H for that key × surface × mode.
 * Block-key TEST inherits parent CAP table H.
 */
export function remapLeftoverReadinessCell(input: { readonly cell: string; readonly capabilityKey: string; readonly surface: ProductCapabilitySurface | ProductReadinessSurface; readonly mode: ProductReadinessMode }): ProductCapabilityGridCell {
    if (isProductCapabilityGridCell(input.cell)) {
        return input.cell;
    }
    if (input.cell === 'PARTIAL') {
        return 'NOT_READY';
    }
    if (input.cell === 'TEST') {
        return remapLeftoverTestCell(input.capabilityKey, input.surface, input.mode);
    }
    return 'NOT_READY';
}
function remapLeftoverTestCell(capabilityKey: string, surface: ProductCapabilitySurface | ProductReadinessSurface, mode: ProductReadinessMode): ProductCapabilityGridCell {
    const planSurface = normalizeProductCapabilitySurface(surface);
    if (isProductCapabilityId(capabilityKey)) {
        return declaredGridForMode(mode)[capabilityKey][planSurface];
    }
    if (isEntitlementBlockKey(capabilityKey)) {
        const mapped = productCapabilityIdForEntitlementBlock(capabilityKey);
        if (mapped !== undefined) {
            return declaredGridForMode(mode)[mapped][planSurface];
        }
        const parents = readinessExcludedParentCapabilityIdsForEntitlementBlock(capabilityKey);
        if (parents.length === 0) {
            return 'NOT_READY';
        }
        const remapped = parents.map((parentId) => declaredGridForMode(mode)[parentId][planSurface]);
        if (remapped.some((cell) => cell === 'READY')) {
            return 'READY';
        }
        if (remapped.every((cell) => cell === 'n_a')) {
            return 'n_a';
        }
        return 'NOT_READY';
    }
    return 'NOT_READY';
}
export function getDeclaredProductCapabilityGridCell(capabilityId: ProductCapabilityId, surface: ProductCapabilitySurface | ProductReadinessSurface, options?: { readonly explicitDevEnable?: boolean; readonly mode?: ProductReadinessMode }): ProductCapabilityGridCell {
    const mode = options?.mode ?? resolveProductReadinessMode(options?.explicitDevEnable);
    return declaredGridForMode(mode)[capabilityId][normalizeProductCapabilitySurface(surface)];
}
export function declaredProductCapabilityReadiness(capabilityId: ProductCapabilityId, surface: ProductCapabilitySurface | ProductReadinessSurface, options?: { readonly explicitDevEnable?: boolean; readonly mode?: ProductReadinessMode }): ProductCapabilityReadiness {
    if (isNeverActivateProductCapability(capabilityId)) {
        return 'NOT_READY';
    }
    if (isAlwaysOnProductCapability(capabilityId)) {
        return 'READY';
    }
    return collapseProductCapabilityGridCell(getDeclaredProductCapabilityGridCell(capabilityId, surface, options));
}
/**
 * Effective G8 cell collapse. Does not AND SIMPLE (GR-25).
 * CAP-15 is NOT_READY even when SIMPLE is `on`.
 */
export function evaluateProductCapabilityReadiness(input: EvaluateProductCapabilityReadinessInput): ProductCapabilityReadiness {
    if (isNeverActivateProductCapability(input.capabilityId)) {
        return 'NOT_READY';
    }
    if (isAlwaysOnProductCapability(input.capabilityId)) {
        return 'READY';
    }
    const effectiveCell = getProductCapabilityReadiness({
        capabilityId: input.capabilityId,
        surface: input.surface,
        mode: input.mode,
        explicitDevEnable: input.explicitDevEnable,
        override: input.override,
    });
    return collapseProductCapabilityGridCell(effectiveCell);
}
export function isPartnerApiNeverActivate(capabilityId: ProductCapabilityId): boolean {
    return isNeverActivateProductCapability(capabilityId);
}
export function getProductCapabilityReadiness(input: {
    readonly capabilityId: ProductCapabilityId;
    readonly surface: ProductCapabilitySurface | ProductReadinessSurface;
    readonly mode?: ProductReadinessMode;
    readonly explicitDevEnable?: boolean;
    readonly override?: ProductCapabilityGridCell | DeprecatedProductCapabilityGridCell | null;
}): ProductCapabilityReadinessState {
    if (isNeverActivateProductCapability(input.capabilityId)) {
        return 'NOT_READY';
    }
    if (isAlwaysOnProductCapability(input.capabilityId)) {
        return 'READY';
    }
    const mode = input.mode ?? resolveProductReadinessMode(input.explicitDevEnable);
    const declared = getDeclaredProductCapabilityGridCell(input.capabilityId, input.surface, {
        mode,
    });
    const remappedOverride = input.override === undefined || input.override === null
        ? input.override
        : remapLeftoverReadinessCell({
            cell: input.override,
            capabilityKey: input.capabilityId,
            surface: input.surface,
            mode,
        });
    const merged = mergeReadinessCell({
        capabilityId: input.capabilityId,
        declared,
        override: remappedOverride,
    });
    return merged.cell;
}
/**
 * Production-activable iff collapsed readiness is READY.
 * n_a / NOT_READY never activate. TEST synonym cannot open lock 1.
 */
export function isProductCapabilityActivable(input: {
    readonly capabilityId: ProductCapabilityId;
    readonly surface: ProductCapabilitySurface | ProductReadinessSurface;
    readonly mode?: ProductReadinessMode;
    readonly explicitDevEnable?: boolean;
    readonly override?: ProductCapabilityGridCell | DeprecatedProductCapabilityGridCell | null;
}): boolean {
    return evaluateProductCapabilityReadiness(input) === 'READY';
}
export type ProductCapabilityAccessDenyKind = 'TECHNICAL';
export function clientAccessDenyKindForProductCapabilityGridCell(_cell: ProductCapabilityGridCell | DeprecatedProductCapabilityGridCell | string): ProductCapabilityAccessDenyKind {
    return 'TECHNICAL';
}
/**
 * Pre-union readiness/technical axis for an entitlement block.
 * Unmapped leftover still evaluates via lock-1 SSOT callers; this helper
 * returns TECHNICAL when the mapped CAP is not activable.
 */
export function resolveBlockProductCapabilityDenyKind(input: {
    readonly blockKey: EntitlementBlockKey;
    readonly surface: ProductCapabilitySurface | ProductReadinessSurface;
    readonly mode?: ProductReadinessMode;
    readonly explicitDevEnable?: boolean;
    readonly override?: ProductCapabilityGridCell | DeprecatedProductCapabilityGridCell | null;
}): ProductCapabilityAccessDenyKind | undefined {
    const capabilityId = productCapabilityIdForEntitlementBlock(input.blockKey);
    if (capabilityId === undefined) {
        return undefined;
    }
    if (isProductCapabilityActivable({
        capabilityId,
        surface: input.surface,
        mode: input.mode,
        explicitDevEnable: input.explicitDevEnable,
        override: input.override,
    })) {
        return undefined;
    }
    return 'TECHNICAL';
}
/**
 * Merge a platform readiness override into a declared G8 cell.
 * CAP-15 is always NOT_READY (never-activate) — any non-NOT_READY override is rejected.
 * Always-on CAPs (CAP-16) stay READY — any non-READY override is rejected.
 * Declared `n_a` is surface-scoped immutable — any non-`n_a` override is rejected.
 * When override is null/undefined, returns the declared cell (CAP-15 forced to NOT_READY;
 * always-on forced to READY).
 */
export type MergeReadinessCellRejectReason = 'CAP_15_NEVER_ACTIVATE' | 'CAP_ALWAYS_ON' | 'N_A_IMMUTABLE' | 'DEPRECATED_CELL';
export type MergeReadinessCellResult = {
    readonly ok: true;
    readonly cell: ProductCapabilityGridCell;
} | {
    readonly ok: false;
    readonly reason: MergeReadinessCellRejectReason;
    readonly cell: ProductCapabilityGridCell;
};
export type ResolveProductCapabilityReadinessOverride = (surface: ProductReadinessSurface) => ProductCapabilityGridCell | DeprecatedProductCapabilityGridCell | null | undefined;
export type EvaluateProductCapabilityReadinessInput = {
    readonly capabilityId: ProductCapabilityId;
    readonly surface: ProductCapabilitySurface | ProductReadinessSurface;
    readonly explicitDevEnable?: boolean;
    readonly mode?: ProductReadinessMode;
    readonly simpleStates?: Partial<Record<EntitlementBlockKey, SimpleEntitlementState>>;
    readonly override?: ProductCapabilityGridCell | DeprecatedProductCapabilityGridCell | null;
};
export function mergeReadinessCell(input: {
    readonly capabilityId: ProductCapabilityId;
    readonly declared: ProductCapabilityGridCell | DeprecatedProductCapabilityGridCell | string;
    readonly override?: ProductCapabilityGridCell | DeprecatedProductCapabilityGridCell | string | null;
    readonly mode?: ProductReadinessMode;
    readonly surface?: ProductCapabilitySurface | ProductReadinessSurface;
}): MergeReadinessCellResult {
    const mode = input.mode ?? 'production';
    const surface = input.surface ?? 'admin_staff_ops';
    const declared = isProductCapabilityGridCell(input.declared)
        ? input.declared
        : remapLeftoverReadinessCell({
            cell: String(input.declared),
            capabilityKey: input.capabilityId,
            surface,
            mode,
        });
    if (isNeverActivateProductCapability(input.capabilityId)) {
        const override = input.override;
        if (override !== undefined && override !== null && override !== 'NOT_READY') {
            return { ok: false, reason: 'CAP_15_NEVER_ACTIVATE', cell: 'NOT_READY' };
        }
        return { ok: true, cell: 'NOT_READY' };
    }
    if (isAlwaysOnProductCapability(input.capabilityId)) {
        const override = input.override;
        if (override !== undefined && override !== null && override !== 'READY') {
            return { ok: false, reason: 'CAP_ALWAYS_ON', cell: 'READY' };
        }
        return { ok: true, cell: 'READY' };
    }
    if (declared === 'n_a') {
        const override = input.override;
        if (override !== undefined && override !== null && override !== 'n_a') {
            return { ok: false, reason: 'N_A_IMMUTABLE', cell: 'n_a' };
        }
        return { ok: true, cell: 'n_a' };
    }
    if (input.override === undefined || input.override === null) {
        return { ok: true, cell: declared };
    }
    if (isDeprecatedProductCapabilityGridCell(input.override)) {
        return {
            ok: true,
            cell: remapLeftoverReadinessCell({
                cell: input.override,
                capabilityKey: input.capabilityId,
                surface,
                mode,
            }),
        };
    }
    if (!isProductCapabilityGridCell(input.override)) {
        return { ok: false, reason: 'DEPRECATED_CELL', cell: declared };
    }
    return { ok: true, cell: input.override };
}



