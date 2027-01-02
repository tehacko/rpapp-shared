import { applySimpleStateDependencyImplications } from './applySimpleStateDependencyImplications.js';
import {
  clampSimpleStatesToProductionEnableAllowed,
  resolveLock1EnableClampMode,
  type Lock1EnableClampOptions,
} from './lock1ReadinessSsot.js';
import type { EntitlementBlockKey, SimpleEntitlementState } from './types.js';
import type { TenantAllowedPurposes, TenantSurfaceScope } from './tenantScopeTypes.js';

const ON: SimpleEntitlementState = 'on';
const OFF: SimpleEntitlementState = 'off';
const HARD_OFF: SimpleEntitlementState = 'hardOff';

/** Purpose axis — always locked; top „Povolené účely“ picker is the source of truth. */
export const TENANT_PURPOSE_AXIS_BLOCK_KEYS = [
  'product_vending',
  'donation',
] as const satisfies readonly EntitlementBlockKey[];

/** Surface axis — always locked; top „Aplikace zákazník a kiosk“ picker is the source of truth. */
export const TENANT_SURFACE_AXIS_BLOCK_KEYS = [
  'surface_kiosk',
  'surface_customer',
] as const satisfies readonly EntitlementBlockKey[];

/** Blocks whose SIMPLE values are overwritten by tenant scope pickers (never stored in user draft when locked). */
export const TENANT_AXIS_CONTROLLED_BLOCK_KEYS = [
  ...TENANT_PURPOSE_AXIS_BLOCK_KEYS,
  ...TENANT_SURFACE_AXIS_BLOCK_KEYS,
] as const satisfies readonly EntitlementBlockKey[];

export type TenantAxisControlledBlockKey = (typeof TENANT_AXIS_CONTROLLED_BLOCK_KEYS)[number];

function isRuntimeActiveSimpleState(state: SimpleEntitlementState | undefined): boolean {
  return state === 'on' || state === 'softOffVisible' || state === 'softOffHidden';
}

/** Whether SIMPLE state counts as runtime-active (Zapnuto bucket in DEV policy UI). */
export function isRuntimeActiveSimpleEntitlementState(state: SimpleEntitlementState | undefined): boolean {
  return isRuntimeActiveSimpleState(state);
}

/** Default non-axis SIMPLE blocks for new tenants (both commerce + both surfaces). */
export function buildDefaultTenantScopeBaseline(): Partial<Record<EntitlementBlockKey, SimpleEntitlementState>> {
  return {
    sales_point_management: ON,
    payment_rails_strategy: ON,
    payment_cash: ON,
    payment_reconciliation: ON,
    payments_hub_ui: ON,
    bank_inbox_claims_api: ON,
    order_pickup_infrastructure: ON,
    fulfillment_queue: ON,
    pickup_points: ON,
    immediate_self_pickup: ON,
    // All service modes allowed by default (needs wizard retired) — FREE included.
    scheduled_pickup: ON,
    staff_pickup_scan: ON,
    customer_self_collect: ON,
    analytics_basic: ON,
    analytics_overview: ON,
    analytics_explore: ON,
    comms_governance: ON,
    tenant_ops_settings: ON,
    audit_logs_admin_ui: OFF,
    audit_intelligence: HARD_OFF,
    inventory_management: OFF,
    inventory_operations: HARD_OFF,
    inventory_incidents: HARD_OFF,
    // Package E — PRO automation children default hardOff (placement ≠ runtime ON).
    donation_recurring: HARD_OFF,
    tenant_ops_automation: HARD_OFF,
    restock_alerts: HARD_OFF,
    // E-shop FREE keep-on (shipping is part of the pack; CapMap G-13 → eshop only).
    // Pro+ children default hardOff / SMS soft-off.
    eshop: ON,
    eshop_conversion: HARD_OFF,
    notify_email: HARD_OFF,
    notify_team_chat: HARD_OFF,
    notify_sms: OFF,
    notify_in_app: HARD_OFF,
    notify_desk_chime: HARD_OFF,
    notify_web_push: HARD_OFF,
    notify_messaging_app: HARD_OFF,
    notify_outbound_webhook: HARD_OFF,
    eshop_stats: ON,
    bank_account_providers: HARD_OFF,
    receipt_provider_overrides: HARD_OFF,
    team_management_core: OFF,
    // Commercial Události — default hardOff; platform /dev/inbox uses platform
    // default-allow (not this baseline). Do not add to DEFAULT_OFF_ROLLOUT.
    incident_centre_ui: HARD_OFF,
    loyalty_program: OFF,
    promotions_program: OFF,
  };
}

export function isAxisControlledEntitlementBlock(blockKey: EntitlementBlockKey): blockKey is TenantAxisControlledBlockKey {
  return (TENANT_AXIS_CONTROLLED_BLOCK_KEYS as readonly EntitlementBlockKey[]).includes(blockKey);
}

/** Product-commerce blocks forced off and locked when allowedPurposes is DONATION_ONLY. */
const DONATION_ONLY_PRODUCT_PICKUP_BLOCK_KEYS = [
  'order_pickup_infrastructure',
  'fulfillment_queue',
  'pickup_points',
  'immediate_self_pickup',
  'scheduled_pickup',
  'staff_pickup_scan',
  'customer_self_collect',
] as const satisfies readonly EntitlementBlockKey[];

/** Product-commerce blocks locked ON whenever product vending is part of tenant allowed purposes. */
export const TENANT_PRODUCT_PURPOSE_LOCKED_BLOCK_KEYS = [
  'catalog_administration',
  'inventory_management',
  'product_barcode_administration',
] as const satisfies readonly EntitlementBlockKey[];

export type TenantProductPurposeLockedBlockKey =
  (typeof TENANT_PRODUCT_PURPOSE_LOCKED_BLOCK_KEYS)[number];

export function isProductCommerceAllowed(allowedPurposes: TenantAllowedPurposes): boolean {
  return allowedPurposes === 'BOTH' || allowedPurposes === 'PRODUCT_ONLY';
}

/** SIMPLE-profile blocks forced by allowedPurposes (beyond axis product/donation). */
const DONATION_ONLY_PURPOSE_LOCKED_BLOCK_KEYS = [
  'catalog_administration',
  'inventory_management',
  'product_barcode_administration',
  'inventory_operations',
  'inventory_incidents',
  'restock_alerts',
  'loyalty_program',
  'promotions_program',
  'analytics_basic',
  'analytics_overview',
  'analytics_explore',
  'tax_management',
  'compliance_fiscal_modules',
  ...DONATION_ONLY_PRODUCT_PICKUP_BLOCK_KEYS,
] as const satisfies readonly EntitlementBlockKey[];

/** Donation-child blocks forced hardOff when product-only (no donation purpose). */
const PRODUCT_ONLY_DONATION_CHILD_LOCKED_BLOCK_KEYS = [
  'donation_recurring',
] as const satisfies readonly EntitlementBlockKey[];

/** SIMPLE-profile blocks forced by surfaceScope (beyond axis kiosk/customer). */
const SURFACE_SCOPE_LOCKED_BLOCK_KEYS = [
  'customer_auth_pwa',
  'realtime_device_transport',
] as const satisfies readonly EntitlementBlockKey[];

/**
 * True when SIMPLE state is fully determined by tenant scope pickers (not editable in DEV policy UI).
 */
export function isTenantScopeLockedBlock(
  blockKey: EntitlementBlockKey,
  allowedPurposes: TenantAllowedPurposes,
  _surfaceScope: TenantSurfaceScope,
): boolean {
  if ((TENANT_PURPOSE_AXIS_BLOCK_KEYS as readonly EntitlementBlockKey[]).includes(blockKey)) {
    return true;
  }
  if ((TENANT_SURFACE_AXIS_BLOCK_KEYS as readonly EntitlementBlockKey[]).includes(blockKey)) {
    return true;
  }
  if (allowedPurposes === 'DONATION_ONLY') {
    return (DONATION_ONLY_PURPOSE_LOCKED_BLOCK_KEYS as readonly EntitlementBlockKey[]).includes(blockKey);
  }
  if (allowedPurposes === 'PRODUCT_ONLY') {
    if (
      (PRODUCT_ONLY_DONATION_CHILD_LOCKED_BLOCK_KEYS as readonly EntitlementBlockKey[]).includes(
        blockKey,
      )
    ) {
      return true;
    }
  }
  if (isProductCommerceAllowed(allowedPurposes)) {
    return (TENANT_PRODUCT_PURPOSE_LOCKED_BLOCK_KEYS as readonly EntitlementBlockKey[]).includes(
      blockKey,
    );
  }
  return (SURFACE_SCOPE_LOCKED_BLOCK_KEYS as readonly EntitlementBlockKey[]).includes(blockKey);
}

export function stripAxisControlledSimpleStates(
  states: Partial<Record<EntitlementBlockKey, SimpleEntitlementState>>,
  scope?: {
    readonly allowedPurposes: TenantAllowedPurposes;
    readonly surfaceScope: TenantSurfaceScope;
  },
): Partial<Record<EntitlementBlockKey, SimpleEntitlementState>> {
  const result: Partial<Record<EntitlementBlockKey, SimpleEntitlementState>> = { ...states };
  for (const key of TENANT_AXIS_CONTROLLED_BLOCK_KEYS) {
    if (scope === undefined || isTenantScopeLockedBlock(key, scope.allowedPurposes, scope.surfaceScope)) {
      delete result[key];
    }
  }
  return result;
}

function applyAllowedPurposesToStates(
  allowedPurposes: TenantAllowedPurposes,
  states: Partial<Record<EntitlementBlockKey, SimpleEntitlementState>>,
): Partial<Record<EntitlementBlockKey, SimpleEntitlementState>> {
  const result = { ...states };
  switch (allowedPurposes) {
    case 'PRODUCT_ONLY':
      result.product_vending = ON;
      result.donation = OFF;
      result.donation_recurring = HARD_OFF;
      result.catalog_administration = ON;
      result.inventory_management = ON;
      result.product_barcode_administration = ON;
      break;
    case 'DONATION_ONLY':
      result.product_vending = OFF;
      result.donation = ON;
      result.inventory_management = OFF;
      result.inventory_operations = HARD_OFF;
      result.inventory_incidents = HARD_OFF;
      result.restock_alerts = HARD_OFF;
      result.loyalty_program = OFF;
      result.promotions_program = OFF;
      result.catalog_administration = HARD_OFF;
      result.product_barcode_administration = HARD_OFF;
      result.analytics_basic = OFF;
      result.analytics_overview = OFF;
      result.analytics_explore = OFF;
      result.tax_management = OFF;
      result.compliance_fiscal_modules = OFF;
      for (const blockKey of DONATION_ONLY_PRODUCT_PICKUP_BLOCK_KEYS) {
        result[blockKey] = OFF;
      }
      break;
    case 'BOTH':
      result.product_vending = ON;
      if (states.donation === undefined || states.donation === 'on' || states.donation === 'softOffVisible' || states.donation === 'softOffHidden') {
        result.donation = ON;
      }
      if (
        states.analytics_basic === undefined ||
        states.analytics_basic === 'on' ||
        states.analytics_basic === 'softOffVisible' ||
        states.analytics_basic === 'softOffHidden'
      ) {
        result.analytics_basic = ON;
      }
      if (
        states.analytics_overview === undefined ||
        states.analytics_overview === 'on' ||
        states.analytics_overview === 'softOffVisible' ||
        states.analytics_overview === 'softOffHidden'
      ) {
        result.analytics_overview = ON;
      }
      if (
        states.analytics_explore === undefined ||
        states.analytics_explore === 'on' ||
        states.analytics_explore === 'softOffVisible' ||
        states.analytics_explore === 'softOffHidden'
      ) {
        result.analytics_explore = ON;
      }
      result.pickup_points = ON;
      result.catalog_administration = ON;
      result.inventory_management = ON;
      result.product_barcode_administration = ON;
      break;
  }
  return result;
}

function applySurfaceScopeToStates(
  surfaceScope: TenantSurfaceScope,
  states: Partial<Record<EntitlementBlockKey, SimpleEntitlementState>>,
): Partial<Record<EntitlementBlockKey, SimpleEntitlementState>> {
  const result = { ...states };
  switch (surfaceScope) {
    case 'KIOSK_ONLY':
      result.surface_kiosk = ON;
      result.surface_customer = OFF;
      result.customer_auth_pwa = OFF;
      result.realtime_device_transport = ON;
      break;
    case 'CUSTOMER_ONLY':
      result.surface_kiosk = OFF;
      result.surface_customer = ON;
      result.customer_auth_pwa = ON;
      // Customer shop catalog SSE (/events/:salesPointId) needs live transport
      // without enabling the kiosk surface (bookstore / payment-only tenants).
      result.realtime_device_transport = ON;
      break;
    case 'BOTH':
      result.surface_kiosk = ON;
      result.surface_customer = ON;
      result.customer_auth_pwa = ON;
      result.realtime_device_transport = ON;
      break;
  }
  return result;
}

/** Applies tenant commerce + surface scope onto SIMPLE states (axis blocks overwritten). */
export function applyTenantScopeToSimpleStates(
  allowedPurposes: TenantAllowedPurposes,
  surfaceScope: TenantSurfaceScope,
  current?: Partial<Record<EntitlementBlockKey, SimpleEntitlementState>>,
  lock1?: Lock1EnableClampOptions,
): Partial<Record<EntitlementBlockKey, SimpleEntitlementState>> {
  const base = {
    ...buildDefaultTenantScopeBaseline(),
    ...current,
  };
  const withCommerce = applyAllowedPurposesToStates(allowedPurposes, base);
  const withSurfaces = applySurfaceScopeToStates(surfaceScope, withCommerce);
  const implied = applySimpleStateDependencyImplications(withSurfaces);
  const clampOptions =
    lock1 === undefined
      ? undefined
      : {
          resolveOverride: lock1.resolveOverride,
          lookupOverride: lock1.lookupOverride,
          mode: resolveLock1EnableClampMode(lock1.mode),
        };
  const clamped = clampSimpleStatesToProductionEnableAllowed(implied, clampOptions);
  const reImplied = applySimpleStateDependencyImplications(clamped);
  const scoped = clampSimpleStatesToProductionEnableAllowed(reImplied, clampOptions);
  // Notify OR-parent contract can reopen notify_* On after the prior clamp.
  return clampSimpleStatesToProductionEnableAllowed(
    applyNotifyOrParentSimpleContract(scoped),
    clampOptions,
  );
}

const NOTIFY_OR_PARENT_CHANNEL_KEYS = [
  'notify_email',
  'notify_team_chat',
  'notify_in_app',
  'notify_desk_chime',
  'notify_web_push',
  'notify_messaging_app',
  'notify_outbound_webhook',
] as const satisfies readonly EntitlementBlockKey[];

/**
 * Notify channels use OR parents (eshop | pickup cluster).
 * Exactly one parent OPEN must not HARD_OFF notify_* solely because the other parent is OFF.
 * Both OPEN keeps the packaged HARD_OFF default so operators opt in.
 * SMS stays DEFAULT_OFF (`off`), never HARD_OFF, on those inverse fixtures.
 */
export function applyNotifyOrParentSimpleContract(
  states: Partial<Record<EntitlementBlockKey, SimpleEntitlementState>>,
): Partial<Record<EntitlementBlockKey, SimpleEntitlementState>> {
  const result = { ...states };
  const pickupOn =
    result.order_pickup_infrastructure === 'on' ||
    result.order_pickup_infrastructure === 'softOffVisible' ||
    result.order_pickup_infrastructure === 'softOffHidden';
  const eshopOn =
    result.eshop === 'on' || result.eshop === 'softOffVisible' || result.eshop === 'softOffHidden';
  if (pickupOn === eshopOn) {
    return result;
  }
  for (const key of NOTIFY_OR_PARENT_CHANNEL_KEYS) {
    if (result[key] === 'hardOff' || result[key] === 'off' || result[key] === undefined) {
      result[key] = 'on';
    }
  }
  if (result.notify_sms === 'hardOff' || result.notify_sms === undefined) {
    result.notify_sms = 'off';
  }
  return result;
}

export function inferAllowedPurposesFromSimpleStates(
  states: Partial<Record<EntitlementBlockKey, SimpleEntitlementState>>,
): TenantAllowedPurposes {
  const productOn = isRuntimeActiveSimpleState(states.product_vending);
  const donationOn = isRuntimeActiveSimpleState(states.donation);
  if (productOn && donationOn) {
    return 'BOTH';
  }
  if (donationOn) {
    return 'DONATION_ONLY';
  }
  if (productOn) {
    return 'PRODUCT_ONLY';
  }
  return 'BOTH';
}

export function inferSurfaceScopeFromSimpleStates(
  states: Partial<Record<EntitlementBlockKey, SimpleEntitlementState>>,
): TenantSurfaceScope {
  const kioskOn = isRuntimeActiveSimpleState(states.surface_kiosk);
  const customerOn = isRuntimeActiveSimpleState(states.surface_customer);
  if (kioskOn && customerOn) {
    return 'BOTH';
  }
  if (kioskOn) {
    return 'KIOSK_ONLY';
  }
  if (customerOn) {
    return 'CUSTOMER_ONLY';
  }
  return 'BOTH';
}

/** Blocks whose explicit inactive SIMPLE values must survive axis strip + scope resolve (save/draft rebuild). */
export const EXPLICIT_INACTIVE_REINJECT_BLOCK_KEYS = [
  'donation',
  'analytics_basic',
  'analytics_overview',
  'analytics_explore',
] as const satisfies readonly EntitlementBlockKey[];

/**
 * Re-applies explicit off/hardOff from source after axis-controlled keys are stripped.
 * Mirrors donation on BOTH save path; analytics use the same contract since 2.3.1.
 */
export function reinjectExplicitInactiveSimpleStates(
  scopeBase: Partial<Record<EntitlementBlockKey, SimpleEntitlementState>>,
  sourceStates: Partial<Record<EntitlementBlockKey, SimpleEntitlementState>>,
  blockKeys: readonly EntitlementBlockKey[] = EXPLICIT_INACTIVE_REINJECT_BLOCK_KEYS,
): Partial<Record<EntitlementBlockKey, SimpleEntitlementState>> {
  const result: Partial<Record<EntitlementBlockKey, SimpleEntitlementState>> = { ...scopeBase };
  for (const blockKey of blockKeys) {
    const explicit = sourceStates[blockKey];
    if (explicit !== undefined && !isRuntimeActiveSimpleEntitlementState(explicit)) {
      result[blockKey] = explicit;
    }
  }
  return result;
}

/** Preserve hardOff when dependency implications soften to off (UI Tvrdé vypnutí must stick). */
export function preserveHardOffSimpleStates(
  implied: Partial<Record<EntitlementBlockKey, SimpleEntitlementState>>,
  sourceStates: Partial<Record<EntitlementBlockKey, SimpleEntitlementState>>,
  blockKeys: readonly EntitlementBlockKey[] = EXPLICIT_INACTIVE_REINJECT_BLOCK_KEYS,
): Partial<Record<EntitlementBlockKey, SimpleEntitlementState>> {
  let result = implied;
  for (const blockKey of blockKeys) {
    if (sourceStates[blockKey] === 'hardOff' && result[blockKey] === 'off') {
      result = { ...result, [blockKey]: 'hardOff' };
    }
  }
  return result;
}
