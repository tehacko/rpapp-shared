/**
 * Lock-1 capability-readiness SSOT.
 * Consumed by backend and every frontend. Catalog DAG evaluates here against
 * lock-1 READY cells, not lock-3 CORE always-on SIMPLE.
 *
 * NEVER import admin-app or up-backend into this module.
 */
import { ENTITLEMENT_BLOCK_KEYS, getEntitlementBlockCatalogEntry, isEntitlementBlockKey } from './catalog.js';
import { isLock1ParentActive } from './catalogParentSatisfaction.js';
import {
  entitlementBlockKeysForProductCapability,
  isAlwaysOnProductCapability,
  isNeverActivateProductCapability,
  isProductCapabilityId,
  productCapabilityIdForEntitlementBlock,
  readinessExcludedParentCapabilityIdsForEntitlementBlock,
  type ProductCapabilityId,
} from './productCapabilityMap.js';
import {
  getProductCapabilityReadiness,
  normalizeProductCapabilitySurface,
  remapLeftoverReadinessCell,
  resolveProductReadinessMode,
  type DeprecatedProductCapabilityGridCell,
  type ProductCapabilityGridCell,
  type ProductCapabilitySurface,
  type ProductReadinessMode,
  type ProductReadinessSurface,
  type ResolveProductCapabilityReadinessOverride,
} from './productCapabilityReadiness.js';
import type { EntitlementBlockKey, EntitlementRuntimeMode, SimpleEntitlementState } from './types.js';

export type Lock1OverrideLookup = (
  capabilityKey: string,
  surface: ProductCapabilitySurface,
  mode: ProductReadinessMode,
) => ProductCapabilityGridCell | DeprecatedProductCapabilityGridCell | string | null | undefined;

export type ResolveEffectiveReadinessCellInput = {
  readonly blockKey?: EntitlementBlockKey;
  readonly capabilityId?: ProductCapabilityId;
  readonly surface: ProductCapabilitySurface | ProductReadinessSurface;
  readonly mode?: ProductReadinessMode;
  readonly lookupOverride?: Lock1OverrideLookup;
};

function availabilityRank(cell: ProductCapabilityGridCell): 0 | 1 {
  return cell === 'READY' ? 1 : 0;
}

function minRankCell(
  left: ProductCapabilityGridCell,
  right: ProductCapabilityGridCell,
): ProductCapabilityGridCell {
  if (left === 'READY' && right === 'READY') {
    return 'READY';
  }
  if (left === 'n_a' || right === 'n_a') {
    return 'n_a';
  }
  return 'NOT_READY';
}

function lookupRemappedOverride(
  lookup: Lock1OverrideLookup | undefined,
  capabilityKey: string,
  surface: ProductCapabilitySurface,
  mode: ProductReadinessMode,
): ProductCapabilityGridCell | null {
  if (lookup === undefined) {
    return null;
  }
  const raw = lookup(capabilityKey, surface, mode);
  if (raw === undefined || raw === null) {
    return null;
  }
  return remapLeftoverReadinessCell({
    cell: String(raw),
    capabilityKey,
    surface,
    mode,
  });
}

function resolveCapStoredCell(
  capabilityId: ProductCapabilityId,
  surface: ProductCapabilitySurface,
  mode: ProductReadinessMode,
  lookupOverride: Lock1OverrideLookup | undefined,
): ProductCapabilityGridCell {
  const override = lookupRemappedOverride(lookupOverride, capabilityId, surface, mode);
  return getProductCapabilityReadiness({
    capabilityId,
    surface,
    mode,
    override,
  });
}

function resolveBlockStoredCellWithoutDag(
  blockKey: EntitlementBlockKey,
  surface: ProductCapabilitySurface,
  mode: ProductReadinessMode,
  lookupOverride: Lock1OverrideLookup | undefined,
): ProductCapabilityGridCell {
  const mappedCap = productCapabilityIdForEntitlementBlock(blockKey);
  if (mappedCap !== undefined) {
    if (isNeverActivateProductCapability(mappedCap)) {
      return 'NOT_READY';
    }
    if (isAlwaysOnProductCapability(mappedCap)) {
      return 'READY';
    }
    const parentCapStored = resolveCapStoredCell(mappedCap, surface, mode, lookupOverride);
    if (parentCapStored === 'n_a') {
      return 'n_a';
    }
    const blockOverride = lookupRemappedOverride(lookupOverride, blockKey, surface, mode);
    const blockStored = blockOverride ?? parentCapStored;
    return minRankCell(blockStored, parentCapStored);
  }

  const excludedParents = readinessExcludedParentCapabilityIdsForEntitlementBlock(blockKey);
  if (excludedParents.length === 0) {
    const blockOverride = lookupRemappedOverride(lookupOverride, blockKey, surface, mode);
    return blockOverride ?? 'READY';
  }

  const parentCells = excludedParents.map((parentId) =>
    resolveCapStoredCell(parentId, surface, mode, lookupOverride),
  );
  const atLeastOneReady = parentCells.some((cell) => cell === 'READY');
  if (!atLeastOneReady) {
    if (parentCells.every((cell) => cell === 'n_a')) {
      return 'n_a';
    }
    return 'NOT_READY';
  }

  const blockOverride = lookupRemappedOverride(lookupOverride, blockKey, surface, mode);
  if (blockOverride !== null && availabilityRank(blockOverride) === 0) {
    return blockOverride;
  }
  return 'READY';
}

/**
 * Lock-1 catalog DAG. AND / required parents still fail-close when a parent is
 * n_a or NOT_READY (customer CAP-06 n_a closes scheduled_pickup).
 * OR parents: n_a means the parent capability is not hosted on this surface.
 * Those n_a OR parents are ignored. If every OR parent is n_a, the OR is
 * vacuously satisfied so pickup CAP-06 READY can keep order_pickup_infrastructure
 * open even though surface_kiosk and surface_customer are n_a on pickup.
 */
function lock1CatalogParentsSatisfied(
  blockKey: EntitlementBlockKey,
  resolveCell: (parentKey: EntitlementBlockKey) => ProductCapabilityGridCell,
): boolean {
  const entry = getEntitlementBlockCatalogEntry(blockKey);
  const isReady = (parentKey: EntitlementBlockKey): boolean =>
    isLock1ParentActive(parentKey, (key) => resolveCell(key) === 'READY');

  const alwaysRequired = entry.requiredParentKeys ?? [];
  if (alwaysRequired.length > 0 && !alwaysRequired.every((key) => isReady(key))) {
    return false;
  }

  const parentKeys = entry.parentKeys;
  if (parentKeys.length === 0) {
    return true;
  }

  const optional = new Set(entry.optionalParentKeys ?? []);
  const requiredParents = parentKeys.filter((key) => !optional.has(key));

  if (entry.parentOperator === 'OR') {
    const hosted = parentKeys.filter((key) => resolveCell(key) !== 'n_a');
    if (hosted.length === 0) {
      return true;
    }
    return hosted.some((key) => isReady(key));
  }

  if (requiredParents.length === 0) {
    return true;
  }

  return requiredParents.every((key) => isReady(key));
}

function catalogDagClosesChild(
  blockKey: EntitlementBlockKey,
  resolveCell: (parentKey: EntitlementBlockKey) => ProductCapabilityGridCell,
): boolean {
  return !lock1CatalogParentsSatisfied(blockKey, resolveCell);
}

function resolveAllEffectiveCells(input: {
  readonly surface: ProductCapabilitySurface;
  readonly mode: ProductReadinessMode;
  readonly lookupOverride?: Lock1OverrideLookup;
}): ReadonlyMap<EntitlementBlockKey, ProductCapabilityGridCell> {
  const cells = new Map<EntitlementBlockKey, ProductCapabilityGridCell>();
  const resolving = new Set<EntitlementBlockKey>();

  const resolveOne = (blockKey: EntitlementBlockKey): ProductCapabilityGridCell => {
    const cached = cells.get(blockKey);
    if (cached !== undefined) {
      return cached;
    }
    if (resolving.has(blockKey)) {
      return 'NOT_READY';
    }
    resolving.add(blockKey);

    let cell = resolveBlockStoredCellWithoutDag(
      blockKey,
      input.surface,
      input.mode,
      input.lookupOverride,
    );
    const mappedCap = productCapabilityIdForEntitlementBlock(blockKey);
    const kernelAlwaysOn = mappedCap !== undefined && isAlwaysOnProductCapability(mappedCap);
    if (!kernelAlwaysOn && availabilityRank(cell) === 1) {
      if (catalogDagClosesChild(blockKey, resolveOne)) {
        cell = 'NOT_READY';
      }
    }

    resolving.delete(blockKey);
    cells.set(blockKey, cell);
    return cell;
  };

  for (const blockKey of ENTITLEMENT_BLOCK_KEYS) {
    resolveOne(blockKey);
  }
  return cells;
}

/**
 * Effective lock-1 cell for a CAP or entitlement block on this surface × tenant mode.
 * Parent-wins; leftover PARTIAL/TEST remapped; catalog DAG close-only.
 */
export function resolveEffectiveReadinessCell(
  input: ResolveEffectiveReadinessCellInput,
): ProductCapabilityGridCell {
  const surface = normalizeProductCapabilitySurface(input.surface);
  const mode = input.mode ?? resolveProductReadinessMode();

  if (input.blockKey !== undefined) {
    return resolveAllEffectiveCells({
      surface,
      mode,
      lookupOverride: input.lookupOverride,
    }).get(input.blockKey) ?? 'NOT_READY';
  }

  if (input.capabilityId !== undefined) {
    if (isNeverActivateProductCapability(input.capabilityId)) {
      return 'NOT_READY';
    }
    if (isAlwaysOnProductCapability(input.capabilityId)) {
      return 'READY';
    }
    const capCell = resolveCapStoredCell(
      input.capabilityId,
      surface,
      mode,
      input.lookupOverride,
    );
    if (availabilityRank(capCell) === 0) {
      return capCell;
    }
    const mapped = entitlementBlockKeysForProductCapability(input.capabilityId);
    if (mapped.length === 0) {
      return capCell;
    }
    const cells = resolveAllEffectiveCells({
      surface,
      mode,
      lookupOverride: input.lookupOverride,
    });
    if (mapped.every((blockKey) => cells.get(blockKey) === 'READY')) {
      return 'READY';
    }
    return 'NOT_READY';
  }

  return 'NOT_READY';
}

export function isReadinessLockOpen(input: ResolveEffectiveReadinessCellInput): boolean {
  return resolveEffectiveReadinessCell(input) === 'READY';
}

export type ReadinessCeilingBlockFlags = {
  readonly visible?: boolean;
  readonly allowReads?: boolean;
  readonly allowWrites?: boolean;
  readonly entitled?: boolean;
  readonly posture?: string;
};

/**
 * Apply lock-1 ceiling to a named-surface block snapshot. Does not mutate
 * tenant-wide commercial snapshot flags in place when used as a copy.
 */
export function applyReadinessCeilingToBlockSnapshot<T extends ReadinessCeilingBlockFlags>(
  blocks: Readonly<Record<string, T>>,
  input: {
    readonly surface: ProductCapabilitySurface | ProductReadinessSurface;
    readonly mode?: ProductReadinessMode;
    readonly lookupOverride?: Lock1OverrideLookup;
  },
): Record<string, T> {
  const surface = normalizeProductCapabilitySurface(input.surface);
  const mode = input.mode ?? resolveProductReadinessMode();
  const cells = resolveAllEffectiveCells({
    surface,
    mode,
    lookupOverride: input.lookupOverride,
  });
  const next: Record<string, T> = {};
  for (const [rawKey, flags] of Object.entries(blocks)) {
    const blockKey = rawKey as EntitlementBlockKey;
    const open = cells.get(blockKey) === 'READY';
    if (open) {
      next[rawKey] = flags;
      continue;
    }
    next[rawKey] = {
      ...flags,
      visible: false,
      allowReads: false,
      allowWrites: false,
      entitled: false,
      posture: flags.posture === undefined ? flags.posture : 'DENY',
    };
  }
  return next;
}

function lookupFromSurfaceResolver(
  resolveOverride: ResolveProductCapabilityReadinessOverride | undefined,
  capabilityKey: string,
  surface: ProductCapabilitySurface,
  _mode: ProductReadinessMode,
): ProductCapabilityGridCell | DeprecatedProductCapabilityGridCell | null | undefined {
  if (resolveOverride === undefined) {
    return null;
  }
  const shortSurface = (
    Object.entries({
      admin: 'admin_staff_ops',
      kiosk: 'kiosk_kiosk_device',
      customer: 'customer_mobile_shop',
      pickup: 'pickup_staff_ops',
    }) as Array<[ProductReadinessSurface, ProductCapabilitySurface]>
  ).find(([, plan]) => plan === surface)?.[0];
  if (shortSurface === undefined) {
    return null;
  }
  if (!isProductCapabilityId(capabilityKey)) {
    return null;
  }
  return resolveOverride(shortSurface);
}

/**
 * Tenant-wide ENABLE is legal only when lock 1 is open on admin_staff_ops × tenant mode.
 */
export function isProductCapabilityProductionEnableAllowed(
  capabilityId: ProductCapabilityId,
  options?: {
    readonly resolveOverride?: ResolveProductCapabilityReadinessOverride;
    readonly lookupOverride?: Lock1OverrideLookup;
  },
): boolean {
  if (isNeverActivateProductCapability(capabilityId)) {
    return false;
  }
  const lookup =
    options?.lookupOverride ??
    (options?.resolveOverride === undefined
      ? undefined
      : (capabilityKey, surface, mode) =>
          lookupFromSurfaceResolver(options.resolveOverride, capabilityKey, surface, mode));
  return isReadinessLockOpen({
    capabilityId,
    surface: 'admin_staff_ops',
    mode: 'production',
    lookupOverride: lookup,
  });
}

export function isEntitlementBlockProductionEnableAllowed(
  blockKey: EntitlementBlockKey,
  options?: {
    readonly resolveOverride?: ResolveProductCapabilityReadinessOverride;
    readonly lookupOverride?: Lock1OverrideLookup;
    readonly mode?: ProductReadinessMode;
  },
): boolean {
  const mode = options?.mode ?? 'production';
  const lookup =
    options?.lookupOverride ??
    (options?.resolveOverride === undefined
      ? undefined
      : (capabilityKey, surface, lookupMode) =>
          lookupFromSurfaceResolver(options.resolveOverride, capabilityKey, surface, lookupMode));
  return isReadinessLockOpen({
    blockKey,
    surface: 'admin_staff_ops',
    mode,
    lookupOverride: lookup,
  });
}

export function isProductCapabilityTestModeEnableAllowed(
  capabilityId: ProductCapabilityId,
  options?: {
    readonly resolveOverride?: ResolveProductCapabilityReadinessOverride;
    readonly lookupOverride?: Lock1OverrideLookup;
  },
): boolean {
  if (isNeverActivateProductCapability(capabilityId)) {
    return false;
  }
  const lookup =
    options?.lookupOverride ??
    (options?.resolveOverride === undefined
      ? undefined
      : (capabilityKey, surface, mode) =>
          lookupFromSurfaceResolver(options.resolveOverride, capabilityKey, surface, mode));
  return isReadinessLockOpen({
    capabilityId,
    surface: 'admin_staff_ops',
    mode: 'test',
    lookupOverride: lookup,
  });
}

export function isEntitlementBlockTestModeEnableAllowed(
  blockKey: EntitlementBlockKey,
  options?: {
    readonly resolveOverride?: ResolveProductCapabilityReadinessOverride;
    readonly lookupOverride?: Lock1OverrideLookup;
  },
): boolean {
  return isEntitlementBlockProductionEnableAllowed(blockKey, {
    ...options,
    mode: 'test',
  });
}

export function clampSimpleStatesToProductionEnableAllowed(
  states: Partial<Record<EntitlementBlockKey, SimpleEntitlementState>>,
  options?: {
    readonly resolveOverride?: ResolveProductCapabilityReadinessOverride;
    readonly lookupOverride?: Lock1OverrideLookup;
    readonly mode?: ProductReadinessMode;
  },
): Partial<Record<EntitlementBlockKey, SimpleEntitlementState>> {
  let changed = false;
  const result: Partial<Record<EntitlementBlockKey, SimpleEntitlementState>> = { ...states };
  for (const [rawKey, state] of Object.entries(result)) {
    const blockKey = rawKey as EntitlementBlockKey;
    if (state !== 'on') {
      continue;
    }
    if (isEntitlementBlockProductionEnableAllowed(blockKey, options)) {
      continue;
    }
    result[blockKey] = 'off';
    changed = true;
  }
  return changed ? result : states;
}

export type Lock1EnableClampMode = ProductReadinessMode | 'PRODUCTION' | 'TEST';

export type Lock1EnableClampOptions = {
  readonly resolveOverride?: ResolveProductCapabilityReadinessOverride;
  readonly lookupOverride?: Lock1OverrideLookup;
  readonly mode?: Lock1EnableClampMode;
};

export type Lock1EnableClampPolicyRow = {
  readonly blockKey: string;
  readonly runtimeMode: string;
  readonly visibilityMode: string;
  readonly mutationMode: string;
};

const LOCK1_ENABLE_CLAMP_OFF_AXES = {
  runtimeMode: 'DISABLED',
  visibilityMode: 'HIDDEN',
  mutationMode: 'READ_ONLY',
} as const;

export function resolveLock1EnableClampMode(
  mode: Lock1EnableClampMode | undefined,
): ProductReadinessMode {
  if (mode === 'test' || mode === 'TEST') {
    return 'test';
  }
  return 'production';
}

/**
 * Persist ENABLE/ALWAYS_ON is legal only when lock 1 is open on admin_staff_ops × tenant mode.
 * CORE cannot bypass. Unmapped leftover persist-true is forbidden.
 */
export function isEntitlementBlockLock1EnableAllowed(
  blockKey: string,
  options?: Lock1EnableClampOptions,
): boolean {
  if (!isEntitlementBlockKey(blockKey)) {
    return false;
  }
  const mode = resolveLock1EnableClampMode(options?.mode);
  return isEntitlementBlockProductionEnableAllowed(blockKey, {
    resolveOverride: options?.resolveOverride,
    lookupOverride: options?.lookupOverride,
    mode,
  });
}

export function clampEntitlementPolicyRowsToLock1EnableAllowed<T extends Lock1EnableClampPolicyRow>(
  rows: readonly T[],
  options?: Lock1EnableClampOptions,
): T[] {
  return rows.map((row) => {
    if (row.runtimeMode !== 'ENABLED' && row.runtimeMode !== 'ALWAYS_ON') {
      return row;
    }
    if (isEntitlementBlockLock1EnableAllowed(row.blockKey, options)) {
      return row;
    }
    return {
      ...row,
      runtimeMode: LOCK1_ENABLE_CLAMP_OFF_AXES.runtimeMode,
      visibilityMode: LOCK1_ENABLE_CLAMP_OFF_AXES.visibilityMode,
      mutationMode: LOCK1_ENABLE_CLAMP_OFF_AXES.mutationMode,
    };
  });
}

export function clampEntitlementPolicyAxesToLock1EnableAllowed<
  T extends {
    readonly runtimeMode: string;
    readonly visibilityMode: string;
    readonly mutationMode: string;
  },
>(blockKey: string, axes: T, options?: Lock1EnableClampOptions): T {
  if (axes.runtimeMode !== 'ENABLED' && axes.runtimeMode !== 'ALWAYS_ON') {
    return axes;
  }
  if (isEntitlementBlockLock1EnableAllowed(blockKey, options)) {
    return axes;
  }
  return {
    ...axes,
    runtimeMode: LOCK1_ENABLE_CLAMP_OFF_AXES.runtimeMode,
    visibilityMode: LOCK1_ENABLE_CLAMP_OFF_AXES.visibilityMode,
    mutationMode: LOCK1_ENABLE_CLAMP_OFF_AXES.mutationMode,
  };
}

export type ProductionEnableDeniedPolicyRow = {
  readonly blockKey: EntitlementBlockKey;
  readonly runtimeMode: EntitlementRuntimeMode;
  readonly capabilityId: ProductCapabilityId;
};

export function collectDeniedProductionEnablePolicyRows(
  policies: readonly {
    readonly blockKey: EntitlementBlockKey;
    readonly runtimeMode: EntitlementRuntimeMode;
  }[],
): readonly ProductionEnableDeniedPolicyRow[] {
  const denied: ProductionEnableDeniedPolicyRow[] = [];
  for (const row of policies) {
    if (row.runtimeMode !== 'ENABLED' && row.runtimeMode !== 'ALWAYS_ON') {
      continue;
    }
    if (isEntitlementBlockProductionEnableAllowed(row.blockKey)) {
      continue;
    }
    const capabilityId =
      productCapabilityIdForEntitlementBlock(row.blockKey) ??
      readinessExcludedParentCapabilityIdsForEntitlementBlock(row.blockKey)[0] ??
      'CAP-16';
    denied.push({
      blockKey: row.blockKey,
      runtimeMode: row.runtimeMode,
      capabilityId,
    });
  }
  return denied;
}

export function lookupOverrideFromRows(
  rows: readonly {
    readonly capabilityKey: string;
    readonly surface: ProductCapabilitySurface;
    readonly gridMode: 'PRODUCTION' | 'TEST';
    readonly readinessCell: string;
  }[],
): Lock1OverrideLookup {
  const map = new Map<string, string>();
  for (const row of rows) {
    map.set(`${row.capabilityKey}|${row.surface}|${row.gridMode}`, row.readinessCell);
  }
  return (capabilityKey, surface, mode) => {
    const gridMode = mode === 'test' ? 'TEST' : 'PRODUCTION';
    return map.get(`${capabilityKey}|${surface}|${gridMode}`) ?? null;
  };
}
