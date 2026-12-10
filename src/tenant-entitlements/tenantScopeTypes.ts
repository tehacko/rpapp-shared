/**
 * Tenant-level commerce + surface scope (Option A — canonical on Tenant row).
 * Drives axis-controlled entitlement blocks; bank allowedPurposes follows tenant.
 * salesMethod is the partner channel SSOT (physical / e-shop) — orthogonal to surfaceScope.
 */

export const TENANT_ALLOWED_PURPOSES = ['PRODUCT_ONLY', 'DONATION_ONLY', 'BOTH'] as const;
export type TenantAllowedPurposes = (typeof TENANT_ALLOWED_PURPOSES)[number];

export const TENANT_SURFACE_SCOPE_IDS = ['KIOSK_ONLY', 'CUSTOMER_ONLY', 'BOTH'] as const;
export type TenantSurfaceScope = (typeof TENANT_SURFACE_SCOPE_IDS)[number];

export const TENANT_SALES_METHOD_IDS = ['UNSET', 'PHYSICAL', 'ESHOP', 'BOTH'] as const;
export type TenantSalesMethod = (typeof TENANT_SALES_METHOD_IDS)[number];

/** Writable partner/Dev values after first set — UNSET is create-default only. */
export const TENANT_SALES_METHOD_SET_IDS = ['PHYSICAL', 'ESHOP', 'BOTH'] as const;
export type TenantSalesMethodSet = (typeof TENANT_SALES_METHOD_SET_IDS)[number];

export function isTenantAllowedPurposes(value: unknown): value is TenantAllowedPurposes {
  return (
    value === 'PRODUCT_ONLY' ||
    value === 'DONATION_ONLY' ||
    value === 'BOTH'
  );
}

export function isTenantSurfaceScope(value: unknown): value is TenantSurfaceScope {
  return value === 'KIOSK_ONLY' || value === 'CUSTOMER_ONLY' || value === 'BOTH';
}

export function isTenantSalesMethod(value: unknown): value is TenantSalesMethod {
  return (
    value === 'UNSET' ||
    value === 'PHYSICAL' ||
    value === 'ESHOP' ||
    value === 'BOTH'
  );
}

export function isTenantSalesMethodSet(value: unknown): value is TenantSalesMethodSet {
  return value === 'PHYSICAL' || value === 'ESHOP' || value === 'BOTH';
}

/**
 * Callers treat null|undefined as UNSET (fail-closed for channel allow).
 * PHYSICAL|BOTH allow physical sale.
 */
export function salesMethodAllowsPhysical(
  salesMethod: TenantSalesMethod | null | undefined
): boolean {
  const method = salesMethod ?? 'UNSET';
  return method === 'PHYSICAL' || method === 'BOTH';
}

/**
 * Callers treat null|undefined as UNSET (fail-closed for channel allow).
 * ESHOP|BOTH allow e-shop.
 */
export function salesMethodAllowsEshop(
  salesMethod: TenantSalesMethod | null | undefined
): boolean {
  const method = salesMethod ?? 'UNSET';
  return method === 'ESHOP' || method === 'BOTH';
}

/**
 * Sidebar channel presence from partner salesMethod SSOT.
 * UNSET (create-default / not chosen yet) → neither limb.
 * After first set (PHYSICAL|ESHOP|BOTH) → at least one limb is always on.
 */
export function channelNavPresenceFromSalesMethod(
  salesMethod: TenantSalesMethod | null | undefined
): { readonly physical: boolean; readonly eshop: boolean } {
  return {
    physical: salesMethodAllowsPhysical(salesMethod),
    eshop: salesMethodAllowsEshop(salesMethod),
  };
}

/**
 * Invariant: only UNSET may hide both channel nav limbs.
 * Set methods always keep ≥1 limb (PHYSICAL|ESHOP|BOTH by construction).
 */
export function salesMethodKeepsAtLeastOneChannelNav(
  salesMethod: TenantSalesMethod | null | undefined
): boolean {
  const method = salesMethod ?? 'UNSET';
  if (method === 'UNSET') {
    return true;
  }
  const presence = channelNavPresenceFromSalesMethod(method);
  return presence.physical || presence.eshop;
}
