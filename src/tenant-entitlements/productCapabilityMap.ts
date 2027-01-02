/**
 * Product CAP-01..CAP-18 → entitlement-block map (plan G8 Kind table + attribution pass).
 *
 * Every catalog block is either:
 * - readiness-mapped to exactly one CAP, or
 * - a readiness-excluded commercial child (display affinity only; never AND-mapped).
 *
 * Unattributed residual is forbidden: a catalog key missing from both maps fails
 * module load. Dual-parent notify_* children list every parent CAP id.
 *
 * bank_account_providers / eshop_* / sales_point_individual_settings stay off CAP-05/CAP-09
 * readiness maps so HARD_OFF / default-off children cannot false-NOT_READY the parent CAP.
 * SPI is Mobilní obchod editor only — Přehled basics (active, name, map) are FIXED under
 * sales_point_management, not SPI.
 * CAP-15 Partner API has no catalog blocks and must never activate.
 *
 * NEVER import admin-app or up-backend into this module.
 */
import { ENTITLEMENT_BLOCK_KEYS, type EntitlementBlockKey } from './types.js';

export const PRODUCT_CAPABILITY_IDS = [
  'CAP-01',
  'CAP-02',
  'CAP-03',
  'CAP-04',
  'CAP-05',
  'CAP-06',
  'CAP-07',
  'CAP-08',
  'CAP-09',
  'CAP-10',
  'CAP-11',
  'CAP-12',
  'CAP-13',
  'CAP-14',
  'CAP-15',
  'CAP-16',
  'CAP-17',
  'CAP-18',
] as const;

export type ProductCapabilityId = (typeof PRODUCT_CAPABILITY_IDS)[number];

export function isProductCapabilityId(value: string): value is ProductCapabilityId {
  return (PRODUCT_CAPABILITY_IDS as readonly string[]).includes(value);
}

/** CAP-15 Partner API — no entitlement blocks; never-activate. */
export const PARTNER_API_CAPABILITY_ID: ProductCapabilityId = 'CAP-15';

/**
 * CAP-16 Platform foundation — runtime kernel (platform_core, transactions,
 * payment_processing_runtime, outbox_runtime). Always-on / non-cancellable:
 * readiness must stay READY or commerce + workers fail closed.
 */
export const PLATFORM_FOUNDATION_CAPABILITY_ID: ProductCapabilityId = 'CAP-16';

export const NEVER_ACTIVATE_PRODUCT_CAPABILITY_IDS = [
  PARTNER_API_CAPABILITY_ID,
] as const satisfies readonly ProductCapabilityId[];

/** Product CAPs that must remain READY (cannot cancel / NOT_READY). */
export const ALWAYS_ON_PRODUCT_CAPABILITY_IDS = [
  PLATFORM_FOUNDATION_CAPABILITY_ID,
] as const satisfies readonly ProductCapabilityId[];

export function isNeverActivateProductCapability(capabilityId: ProductCapabilityId): boolean {
  return (NEVER_ACTIVATE_PRODUCT_CAPABILITY_IDS as readonly string[]).includes(capabilityId);
}

export function isAlwaysOnProductCapability(capabilityId: ProductCapabilityId): boolean {
  return (ALWAYS_ON_PRODUCT_CAPABILITY_IDS as readonly string[]).includes(capabilityId);
}

export const PRODUCT_CAPABILITY_BLOCK_MAP = {
  'CAP-01': [
    'catalog_administration',
    'product_barcode_administration',
    'product_vending',
    'inventory_management',
    'inventory_operations',
    'inventory_incidents',
    // Package E / growth children parented under catalog vending commercially
    'restock_alerts',
    'loyalty_program',
    'promotions_program',
  ],
  'CAP-02': ['donation', 'donation_recurring'],
  'CAP-03': ['surface_customer', 'customer_auth_pwa'],
  'CAP-04': ['surface_kiosk', 'realtime_device_transport'],
  // eshop_* + sales_point_individual_settings: see PRODUCT_CAPABILITY_READINESS_EXCLUDED_CHILDREN
  // CAP-05 readiness = FIXED sales points + e-shop pack — not SPI (default-off Mobilní obchod editor).
  'CAP-05': ['sales_point_management', 'eshop'],
  'CAP-06': [
    'fulfillment_queue',
    'order_pickup_infrastructure',
    'pickup_points',
    'staff_pickup_scan',
  ],
  'CAP-07': [
    'analytics',
    'analytics_basic',
    'analytics_overview',
    'analytics_explore',
    'marketing_qr_console',
  ],
  'CAP-08': [
    'payment_rails_strategy',
    'payment_multi_currency',
    'stripe_integration_strategy',
    'payment_reconciliation',
    'payments_hub_ui',
  ],
  // bank_account_providers: see PRODUCT_CAPABILITY_READINESS_EXCLUDED_CHILDREN
  'CAP-09': ['bank_account_administration', 'bank_inbox_claims_api'],
  'CAP-10': ['tenant_brand_kit'],
  'CAP-11': ['tenant_ops_settings', 'tenant_ops_automation'],
  'CAP-12': [
    'team_management_core',
    'permission_management_rbac',
    'admin_mfa',
    'admin_notifications',
  ],
  'CAP-13': ['payment_cash'],
  'CAP-14': ['immediate_self_pickup', 'customer_self_collect', 'scheduled_pickup'],
  'CAP-15': [],
  /** Platform foundation — always-on kernel; never-sold commercially. */
  'CAP-16': [
    'platform_core',
    'dev_entitlement_policy_editor',
    'transactions',
    'payment_processing_runtime',
    'outbox_runtime',
  ],
  /** Trust & compliance — operator domain; not runtime-kernel (editable readiness). */
  'CAP-17': [
    'audit_event_collection',
    'audit_logs_admin_ui',
    'audit_intelligence',
    'gdpr_consent_admin_ui',
    'incident_centre_ui',
    'tax_management',
    'compliance_fiscal_modules',
    'comms_governance',
  ],
  /** Receipts — commerce domain pack; kept separate from kernel CAP-16. */
  'CAP-18': ['receipt_delivery', 'receipt_provider_overrides'],
} as const satisfies Record<ProductCapabilityId, readonly EntitlementBlockKey[]>;

export const PRODUCT_CAPABILITY_BLOCK_KEYS = PRODUCT_CAPABILITY_BLOCK_MAP;

/**
 * Commercial children nested under a parent CAP for operator UX, but intentionally
 * omitted from PRODUCT_CAPABILITY_BLOCK_MAP so readiness AND does not couple HARD_OFF
 * children to the parent CAP row.
 */
export const PRODUCT_CAPABILITY_READINESS_EXCLUDED_CHILDREN = {
  eshop_conversion: 'CAP-05',
  /** Notify keys stay off readiness maps and dual-attribute CAP-05 or CAP-06. */
  notify_email: ['CAP-05', 'CAP-06'],
  notify_team_chat: ['CAP-05', 'CAP-06'],
  notify_sms: ['CAP-05', 'CAP-06'],
  notify_in_app: ['CAP-05', 'CAP-06'],
  notify_desk_chime: ['CAP-05', 'CAP-06'],
  notify_web_push: ['CAP-05', 'CAP-06'],
  notify_messaging_app: ['CAP-05', 'CAP-06'],
  notify_outbound_webhook: ['CAP-05', 'CAP-06'],
  /** Statistiky child — turning it Off must not NOT_READY CAP-05 e-shop. */
  eshop_stats: 'CAP-05',
  /** Default-off Mobilní obchod editor — must not AND into CAP-05 Sales points readiness. */
  sales_point_individual_settings: 'CAP-05',
  bank_account_providers: 'CAP-09',
} as const satisfies Readonly<
  Partial<Record<EntitlementBlockKey, ProductCapabilityId | readonly ProductCapabilityId[]>>
>;

export type ProductCapabilityDisplayAttribution =
  | { readonly kind: 'mapped'; readonly capabilityId: ProductCapabilityId }
  | {
      readonly kind: 'readiness_excluded_child';
      readonly parentCapabilityId: ProductCapabilityId;
    }
  | { readonly kind: 'unattributed' };

/**
 * Catalog-complete readiness display row. Dual-parent excluded children list every
 * attributed parent CAP. First-parent display (`productCapabilityDisplayForEntitlementBlock`)
 * is not sufficient for these rows.
 */
export type CatalogReadinessDisplayRow = {
  readonly blockKey: EntitlementBlockKey;
  readonly kind: 'mapped' | 'readiness_excluded_child';
  readonly parentCapabilityIds: readonly ProductCapabilityId[];
  readonly independentlyEditable: boolean;
};

const ALLOWED_BLOCK_KEYS = new Set<string>(ENTITLEMENT_BLOCK_KEYS);

for (const [capabilityId, blockKeys] of Object.entries(PRODUCT_CAPABILITY_BLOCK_MAP)) {
  for (const blockKey of blockKeys) {
    if (!ALLOWED_BLOCK_KEYS.has(blockKey)) {
      throw new Error(
        `PRODUCT_CAPABILITY_BLOCK_MAP ${capabilityId} lists unknown blockKey ${JSON.stringify(blockKey)}`,
      );
    }
  }
}

for (const [blockKey, parentId] of Object.entries(PRODUCT_CAPABILITY_READINESS_EXCLUDED_CHILDREN)) {
  if (!ALLOWED_BLOCK_KEYS.has(blockKey)) {
    throw new Error(
      `PRODUCT_CAPABILITY_READINESS_EXCLUDED_CHILDREN lists unknown blockKey ${JSON.stringify(blockKey)}`,
    );
  }
  const parentIds = Array.isArray(parentId) ? parentId : [parentId];
  for (const id of parentIds) {
    if (!isProductCapabilityId(id)) {
      throw new Error(
        `PRODUCT_CAPABILITY_READINESS_EXCLUDED_CHILDREN ${blockKey} parent ${JSON.stringify(id)} is not a product capability`,
      );
    }
  }
}

const BLOCK_TO_CAPABILITY: ReadonlyMap<EntitlementBlockKey, ProductCapabilityId> = (() => {
  const map = new Map<EntitlementBlockKey, ProductCapabilityId>();
  for (const capabilityId of PRODUCT_CAPABILITY_IDS) {
    for (const blockKey of PRODUCT_CAPABILITY_BLOCK_MAP[capabilityId]) {
      const existing = map.get(blockKey);
      if (existing !== undefined && existing !== capabilityId) {
        throw new Error(
          `entitlement block ${JSON.stringify(blockKey)} mapped to both ${existing} and ${capabilityId}`,
        );
      }
      map.set(blockKey, capabilityId);
    }
  }
  for (const blockKey of Object.keys(
    PRODUCT_CAPABILITY_READINESS_EXCLUDED_CHILDREN,
  ) as EntitlementBlockKey[]) {
    if (map.has(blockKey)) {
      throw new Error(
        `entitlement block ${JSON.stringify(blockKey)} cannot be both readiness-mapped and readiness-excluded`,
      );
    }
  }
  return map;
})();

export function entitlementBlockKeysForProductCapability(
  capabilityId: ProductCapabilityId,
): readonly EntitlementBlockKey[] {
  return PRODUCT_CAPABILITY_BLOCK_MAP[capabilityId];
}

export function getProductCapabilityBlockKeys(
  capabilityId: ProductCapabilityId,
): readonly EntitlementBlockKey[] {
  return entitlementBlockKeysForProductCapability(capabilityId);
}

export function productCapabilityIdForEntitlementBlock(
  blockKey: EntitlementBlockKey,
): ProductCapabilityId | undefined {
  return BLOCK_TO_CAPABILITY.get(blockKey);
}

export function readinessExcludedParentCapabilityIdForEntitlementBlock(
  blockKey: EntitlementBlockKey,
): ProductCapabilityId | undefined {
  if (
    !Object.prototype.hasOwnProperty.call(
      PRODUCT_CAPABILITY_READINESS_EXCLUDED_CHILDREN,
      blockKey,
    )
  ) {
    return undefined;
  }
  const parent: ProductCapabilityId | readonly ProductCapabilityId[] =
    PRODUCT_CAPABILITY_READINESS_EXCLUDED_CHILDREN[
      blockKey as keyof typeof PRODUCT_CAPABILITY_READINESS_EXCLUDED_CHILDREN
    ];
  if (typeof parent !== 'string') {
    // Display affinity only. Lock-1 inherit uses
    // readinessExcludedParentCapabilityIdsForEntitlementBlock (at-least-one READY).
    return parent[0];
  }
  return parent;
}

/**
 * Dual-parent excluded children (notify_*) stay lock-1 open when at least one
 * attributed parent CAP is READY. Single-parent children follow that CAP.
 */
export function isReadinessExcludedChildParentCapLockOpen(
  blockKey: EntitlementBlockKey,
  isParentCapReady: (capabilityId: ProductCapabilityId) => boolean,
): boolean {
  const parents = readinessExcludedParentCapabilityIdsForEntitlementBlock(blockKey);
  if (parents.length === 0) {
    return true;
  }
  return parents.some((capabilityId) => isParentCapReady(capabilityId));
}

export function readinessExcludedParentCapabilityIdsForEntitlementBlock(
  blockKey: EntitlementBlockKey,
): readonly ProductCapabilityId[] {
  if (
    !Object.prototype.hasOwnProperty.call(
      PRODUCT_CAPABILITY_READINESS_EXCLUDED_CHILDREN,
      blockKey,
    )
  ) {
    return [];
  }
  const parent: ProductCapabilityId | readonly ProductCapabilityId[] =
    PRODUCT_CAPABILITY_READINESS_EXCLUDED_CHILDREN[
      blockKey as keyof typeof PRODUCT_CAPABILITY_READINESS_EXCLUDED_CHILDREN
    ];
  return typeof parent !== 'string' ? parent : [parent];
}

/**
 * Operator-facing attribution for every catalog block (mapped CAP, excluded child, or
 * Supporting packs / unattributed residual). First excluded parent only — dual-parent
 * notify_* display rows must use catalogReadinessDisplayRows / parentCapabilityIds.
 */
export function productCapabilityDisplayForEntitlementBlock(
  blockKey: EntitlementBlockKey,
): ProductCapabilityDisplayAttribution {
  const mapped = productCapabilityIdForEntitlementBlock(blockKey);
  if (mapped !== undefined) {
    return { kind: 'mapped', capabilityId: mapped };
  }
  const parent = readinessExcludedParentCapabilityIdForEntitlementBlock(blockKey);
  if (parent !== undefined) {
    return { kind: 'readiness_excluded_child', parentCapabilityId: parent };
  }
  return { kind: 'unattributed' };
}

function catalogReadinessDisplayRowForBlock(
  blockKey: EntitlementBlockKey,
): CatalogReadinessDisplayRow | undefined {
  const mapped = productCapabilityIdForEntitlementBlock(blockKey);
  if (mapped !== undefined) {
    return Object.freeze({
      blockKey,
      kind: 'mapped',
      parentCapabilityIds: Object.freeze([mapped]),
      independentlyEditable: true,
    });
  }
  const excludedParents = readinessExcludedParentCapabilityIdsForEntitlementBlock(blockKey);
  if (excludedParents.length === 0) {
    return undefined;
  }
  return Object.freeze({
    blockKey,
    kind: 'readiness_excluded_child',
    parentCapabilityIds: Object.freeze([...excludedParents]),
    independentlyEditable: false,
  });
}

function unattributedCatalogBlockRecoveryMessage(
  missingKeys: readonly EntitlementBlockKey[],
): string {
  const named = missingKeys.map((blockKey) => JSON.stringify(blockKey)).join(', ');
  return (
    `Catalog entitlement block ${named} is unattributed. ` +
    `Add it to PRODUCT_CAPABILITY_BLOCK_MAP or PRODUCT_CAPABILITY_READINESS_EXCLUDED_CHILDREN. ` +
    `Recovery: assign each missing catalog key to exactly one CAP in PRODUCT_CAPABILITY_BLOCK_MAP, ` +
    `or list it as a readiness-excluded child of the parent CAP id(s) in ` +
    `PRODUCT_CAPABILITY_READINESS_EXCLUDED_CHILDREN (dual-parent children must list every parent), ` +
    `then rebuild the shared package and restart consumers.`
  );
}

const CATALOG_READINESS_DISPLAY_ROWS: readonly CatalogReadinessDisplayRow[] = (() => {
  const rows: CatalogReadinessDisplayRow[] = [];
  const missing: EntitlementBlockKey[] = [];
  for (const blockKey of ENTITLEMENT_BLOCK_KEYS) {
    const row = catalogReadinessDisplayRowForBlock(blockKey);
    if (row === undefined) {
      missing.push(blockKey);
      continue;
    }
    rows.push(row);
  }
  if (missing.length > 0) {
    throw new Error(unattributedCatalogBlockRecoveryMessage(missing));
  }
  return Object.freeze(rows);
})();

const CATALOG_READINESS_DISPLAY_ROW_BY_KEY: ReadonlyMap<
  EntitlementBlockKey,
  CatalogReadinessDisplayRow
> = new Map(CATALOG_READINESS_DISPLAY_ROWS.map((row) => [row.blockKey, row]));

/**
 * Every ENTITLEMENT_BLOCK_KEYS entry with mapped vs excluded-child kind, all parent
 * CAP ids, and independentlyEditable. Catalog order; identity is one catalog key.
 */
export function catalogReadinessDisplayRows(): readonly CatalogReadinessDisplayRow[] {
  return CATALOG_READINESS_DISPLAY_ROWS;
}

/**
 * Mapped blocks for that CAP plus excluded children attributed to it. Dual-parent
 * notify_* appear under each parent CAP; identity remains one catalog key.
 */
export function catalogReadinessRowsForCapability(
  capabilityId: ProductCapabilityId,
): readonly CatalogReadinessDisplayRow[] {
  const rows: CatalogReadinessDisplayRow[] = [];
  for (const blockKey of PRODUCT_CAPABILITY_BLOCK_MAP[capabilityId]) {
    const row = CATALOG_READINESS_DISPLAY_ROW_BY_KEY.get(blockKey);
    if (row === undefined) {
      throw new Error(unattributedCatalogBlockRecoveryMessage([blockKey]));
    }
    rows.push(row);
  }
  for (const row of CATALOG_READINESS_DISPLAY_ROWS) {
    if (row.kind !== 'readiness_excluded_child') {
      continue;
    }
    if (row.parentCapabilityIds.includes(capabilityId)) {
      rows.push(row);
    }
  }
  return rows;
}

/** True only for readiness-mapped blocks. Excluded children inherit and stay locked. */
export function isIndependentlyEditableReadinessBlock(
  blockKey: EntitlementBlockKey,
): boolean {
  return CATALOG_READINESS_DISPLAY_ROW_BY_KEY.get(blockKey)?.independentlyEditable === true;
}
