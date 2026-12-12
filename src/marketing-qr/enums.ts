/**
 * Marketing QR HSS v1.3 — shared enum / const unions (G5 / G12 / G17 / G25).
 * Wire spellings for report state are distinct from Prisma enum names (see toWireReportState).
 */

/** Prisma / domain proof states on contacts and projections. */
export const MARKETING_QR_PROOF_STATES = [
  'PROVEN_PRIMARY',
  'ASSIST_ONLY',
  'NO_PROOF',
  'CONSENT_REVOKED',
  'ERASED',
  'POST_CHECKOUT',
  'TIED_UNRESOLVED',
] as const;

export type MarketingQrProofState = (typeof MARKETING_QR_PROOF_STATES)[number];

/**
 * HTTP observation classes (exact literals; never UNSAFE_PROBE).
 * Precedence high→low: SECURITY_PROBE > BOT > PREFETCH > REPEATED_REQUEST > REAL_REQUEST.
 */
export const MARKETING_QR_OBSERVATION_CLASSES = [
  'SECURITY_PROBE',
  'BOT',
  'PREFETCH',
  'REPEATED_REQUEST',
  'REAL_REQUEST',
] as const;

export type MarketingQrObservationClass = (typeof MARKETING_QR_OBSERVATION_CLASSES)[number];

/** Prisma MarketingQrReportState enum names (internal). */
export const MARKETING_QR_PRISMA_REPORT_STATES = [
  'AVAILABLE',
  'N_A',
  'NOT_MEASURABLE',
  'BLOCKED',
] as const;

export type MarketingQrPrismaReportState = (typeof MARKETING_QR_PRISMA_REPORT_STATES)[number];

/**
 * Shared DTO / Admin wire literals for report availability (G12).
 * HSS terms N/A and NEMĚŘITELNÉ are wire/UI only — Prisma uses N_A / NOT_MEASURABLE.
 */
export const MARKETING_QR_REPORT_STATES = [
  'AVAILABLE',
  'N/A',
  'NEMĚŘITELNÉ',
  'BLOCKED',
] as const;

export type MarketingQrReportState = (typeof MARKETING_QR_REPORT_STATES)[number];

/** Per-transaction / per-source attribution wire result (never a report state). */
export const MARKETING_QR_ATTRIBUTION_RESULTS = [
  'PRIMARY',
  'ASSIST',
  'UNASSIGNED',
] as const;

export type MarketingQrAttributionResult = (typeof MARKETING_QR_ATTRIBUTION_RESULTS)[number];

export const MARKETING_QR_DESTINATION_TYPES = ['INTERNAL_ROUTE', 'EXTERNAL_URL'] as const;

export type MarketingQrDestinationType = (typeof MARKETING_QR_DESTINATION_TYPES)[number];

/** System vs manual Marketing QR source kinds (printable SSOT). */
export const MARKETING_QR_SOURCE_KINDS = [
  'SYSTEM_SALES_POINT',
  'SYSTEM_PRODUCT',
  'SYSTEM_ESHOP',
  'MANUAL_CAMPAIGN',
] as const;

export type MarketingQrSourceKind = (typeof MARKETING_QR_SOURCE_KINDS)[number];

export function isMarketingQrSourceKind(value: string): value is MarketingQrSourceKind {
  return (MARKETING_QR_SOURCE_KINDS as readonly string[]).includes(value);
}

export const MARKETING_QR_HTTP_RESULTS = [
  'REDIRECTED',
  'UNKNOWN',
  'INACTIVE',
  'UNSAFE',
  'TENANT_MISMATCH',
] as const;

export type MarketingQrHttpResult = (typeof MARKETING_QR_HTTP_RESULTS)[number];

export const MARKETING_QR_POLICY_ENVIRONMENTS = [
  'DEVELOPMENT',
  'ACCEPTANCE',
  'PRODUCTION',
] as const;

export type MarketingQrPolicyEnvironment = (typeof MARKETING_QR_POLICY_ENVIRONMENTS)[number];

export const MARKETING_QR_PURGE_STATES = ['NONE', 'READY', 'REVOKED', 'ERASED'] as const;

export type MarketingQrPurgeState = (typeof MARKETING_QR_PURGE_STATES)[number];

export const MARKETING_QR_COVERAGE_STATES = ['COMPLETE', 'PARTIAL', 'NONE'] as const;

export type MarketingQrCoverageState = (typeof MARKETING_QR_COVERAGE_STATES)[number];

/**
 * External revenue is never attribution UNASSIGNED — HSS neprokázané.
 * Report wire field `externalRevenueState` is always this constant in v1.3.
 */
export const EXTERNAL_UNPROVEN = 'EXTERNAL_UNPROVEN' as const;

export type MarketingQrExternalRevenueState = typeof EXTERNAL_UNPROVEN;

/**
 * HSS v1.3 G15 pilot freeze: external transitions are in-scope (F5/T10).
 * Manual click may carry opaque handoffId; Issued uses destinationRefHash only.
 */
export const pilotUsesExternalTransitions = true as const;

export function isMarketingQrProofState(value: unknown): value is MarketingQrProofState {
  return (
    typeof value === 'string' &&
    (MARKETING_QR_PROOF_STATES as readonly string[]).includes(value)
  );
}

export function isMarketingQrObservationClass(
  value: unknown,
): value is MarketingQrObservationClass {
  return (
    typeof value === 'string' &&
    (MARKETING_QR_OBSERVATION_CLASSES as readonly string[]).includes(value)
  );
}

export function isMarketingQrReportState(value: unknown): value is MarketingQrReportState {
  return (
    typeof value === 'string' &&
    (MARKETING_QR_REPORT_STATES as readonly string[]).includes(value)
  );
}

export function isMarketingQrAttributionResult(
  value: unknown,
): value is MarketingQrAttributionResult {
  return (
    typeof value === 'string' &&
    (MARKETING_QR_ATTRIBUTION_RESULTS as readonly string[]).includes(value)
  );
}

export function isMarketingQrPrismaReportState(
  value: unknown,
): value is MarketingQrPrismaReportState {
  return (
    typeof value === 'string' &&
    (MARKETING_QR_PRISMA_REPORT_STATES as readonly string[]).includes(value)
  );
}