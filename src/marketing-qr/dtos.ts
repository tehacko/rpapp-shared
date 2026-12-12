import type {
  MarketingQrAttributionResult,
  MarketingQrCoverageState,
  MarketingQrDestinationType,
  MarketingQrExternalRevenueState,
  MarketingQrHttpResult,
  MarketingQrObservationClass,
  MarketingQrPolicyEnvironment,
  MarketingQrProofState,
  MarketingQrPurgeState,
  MarketingQrReportState,
  MarketingQrSourceKind,
} from './enums.js';

/** Per-currency minor-unit total (integer string; never JS float). */
export interface MarketingQrCurrencyTotalDTO {
  readonly currency: string;
  readonly amountMinor: string;
}

/** Admin / list read model for a marketing QR source (opaque sourceId only). */
export interface MarketingQrSourceDTO {
  readonly tenantId: number;
  readonly tenantCode: string;
  readonly sourceId: string;
  readonly kind: MarketingQrSourceKind;
  readonly placementLabel: string;
  readonly actionLabel: string | null;
  readonly eventId: string | null;
  readonly eventLabel: string | null;
  readonly salesPointId: number | null;
  readonly salesPointLabel: string | null;
  readonly productId: number | null;
  readonly productLabel: string | null;
  readonly variantId: number | null;
  readonly variantLabel: string | null;
  readonly dateLabel: string | null;
  readonly destinationType: MarketingQrDestinationType;
  readonly destinationRef: string;
  readonly active: boolean;
  readonly createdAtUtc: string;
  readonly deactivatedAtUtc: string | null;
}

/** Admin create-source body (sourceId is server-generated). MANUAL_CAMPAIGN only. */
export interface CreateMarketingQrSourceDTO {
  readonly placementLabel: string;
  readonly actionLabel?: string | null;
  readonly eventId?: string | null;
  readonly salesPointId?: number | null;
  readonly productId?: number | null;
  readonly variantId?: number | null;
  readonly dateLabel?: string | null;
  readonly destinationType: MarketingQrDestinationType;
  readonly destinationRef: string;
  /** Ignored/rejected if SYSTEM_* — Admin create is MANUAL only. */
  readonly kind?: MarketingQrSourceKind;
}

/** Admin PATCH destination (closes tip + inserts next history row). */
export interface UpdateMarketingQrDestinationDTO {
  readonly destinationType: MarketingQrDestinationType;
  readonly destinationRef: string;
  readonly changeReason: string;
  readonly effectiveFromUtc?: string;
}

export interface MarketingQrDestinationHistoryDTO {
  readonly id: number;
  readonly tenantId: number;
  readonly sourceId: string;
  readonly effectiveFromUtc: string;
  readonly effectiveToUtc: string | null;
  readonly destinationType: MarketingQrDestinationType;
  readonly destinationRef: string;
  readonly changeReason: string;
  readonly actorId: number | null;
  readonly auditEventId: string | null;
  readonly createdAtUtc: string;
}

export interface MarketingQrHttpObservationDTO {
  readonly observationId: string;
  readonly tenantId: number;
  readonly sourceId: string | null;
  readonly observedAtUtc: string;
  readonly result: MarketingQrHttpResult;
  readonly observationClass: MarketingQrObservationClass;
  readonly coarseUserAgentBucket: string | null;
  readonly activeAtObservation: boolean;
}

/** Qualify request wire body — never includes qualifiedSessionId / Session.id. */
export interface MarketingQrContactQualificationRequestDTO {
  readonly sourceId: string;
  readonly tenantCode: string;
  readonly analyticsSessionId: string;
  readonly consentDecisionVersion: string;
}

export type MarketingQrQualificationStatus = 'CREATED' | 'REPLAYED';

/**
 * Customer landing / qualify UI action codes (G17).
 * Distinct from observationClass; never UNSAFE_PROBE.
 */
export const MARKETING_QR_LANDING_ACTIONS = [
  'READY',
  'CONSENT_REQUIRED',
  'CONSENT_REFUSED',
  'CONSENT_REVOKED',
  'ERASED',
  'VALID',
  'INVALID_SOURCE',
  'INACTIVE_SOURCE',
  'UNSAFE_DESTINATION',
  'UNKNOWN_SESSION',
  'GUEST_SESSION_NOT_QUALIFIABLE',
  'SESSION_NOT_QUALIFIABLE',
  'CROSS_TENANT',
  'RETENTION_BLOCKED',
] as const;

export type MarketingQrLandingAction = (typeof MARKETING_QR_LANDING_ACTIONS)[number];

/** Qualify success data — no qualifiedSessionId on the wire. */
export interface MarketingQrContactQualificationResponseDTO {
  readonly qualificationId: string;
  readonly qualificationStatus: MarketingQrQualificationStatus;
  readonly proofState: MarketingQrProofState;
  readonly landingAction: MarketingQrLandingAction;
}

/**
 * G25 contact qualification contract: request + response shapes.
 * Does not expose qualifiedSessionId.
 */
export interface MarketingQrContactQualificationDTO {
  readonly request: MarketingQrContactQualificationRequestDTO;
  readonly response: MarketingQrContactQualificationResponseDTO;
}

/**
 * Window input for report/parser (G10): JSON number or decimal-text string.
 * Trim forbidden; parser owns validation.
 */
export type MarketingQrWindowInput = number | string;

/**
 * Server groupBy breakdown row (Wave 2 Results).
 * Nested `metrics.breakdowns` is always null (no recursive nesting).
 */
export interface MarketingQrReportBreakdownRowDTO {
  readonly groupKey: string;
  readonly groupLabel: string;
  readonly metrics: MarketingQrReportMetricsDTO;
}

/** Shared report metric fields for source + tenant summaries (G12–G14). */
export interface MarketingQrReportMetricsDTO {
  readonly tenantId: number;
  readonly sourceId: string | null;
  readonly sourcePk?: number | null;
  readonly sourceLabel: string | null;
  readonly windowDays: number;
  readonly ruleVersion: string;
  readonly httpRequestCount: number;
  readonly qualifiedSessionCount: number;
  readonly primaryTransactionCount: number;
  readonly grossByCurrency: readonly MarketingQrCurrencyTotalDTO[];
  readonly netByCurrency: readonly MarketingQrCurrencyTotalDTO[];
  readonly assistCount: number;
  readonly unassignedPaidTransactionCount: number;
  readonly unassignedByCurrency: readonly MarketingQrCurrencyTotalDTO[];
  readonly externalRedirectIssuedCount: number;
  readonly outboundClickCount: number;
  readonly externalSalesCount: 0;
  readonly externalRevenueAmountMinor: '0';
  readonly externalRevenueState: MarketingQrExternalRevenueState;
  readonly attributionResult: MarketingQrAttributionResult;
  readonly proofState: MarketingQrProofState;
  readonly coverage: MarketingQrCoverageState;
  readonly availabilityState: MarketingQrReportState;
  readonly denominatorSessionCount: number;
  readonly numeratorSessionCount: number;
  readonly conversionBasisLabel: 'Konverze měřitelných relací';
  readonly handoffLabel: 'Externí předání (neprokázané)';
  readonly blockedReasonCode: string | null;
  readonly placementLabel?: string;
  readonly actionLabel?: string;
  /**
   * null when groupBy omitted; non-null array (possibly empty) when groupBy set.
   * Nested breakdown metrics always carry breakdowns: null.
   */
  readonly breakdowns: readonly MarketingQrReportBreakdownRowDTO[] | null;
}

export type MarketingQrSourceSummaryDTO = MarketingQrReportMetricsDTO;

export type MarketingQrTenantSummaryDTO = MarketingQrReportMetricsDTO;

/**
 * External handoff wire: Issued row (id / optional issuedId alias) and/or manual click handoffId.
 * Issued has no handoffId column; manual click may carry opaque handoffId (e.g. H-1001).
 */
export interface MarketingQrExternalHandoffDTO {
  readonly id: string;
  readonly issuedId?: string;
  readonly tenantId: number;
  readonly sourceId: string;
  readonly destinationHistoryId: number;
  readonly httpRequestId: string;
  readonly observedAtUtc: string;
  readonly destinationType: MarketingQrDestinationType;
  readonly destinationRefHash: string;
  readonly wasCached: boolean;
  readonly activeAtIssue: boolean;
  readonly createdAtUtc: string;
  readonly handoffId?: string | null;
}

export interface MarketingQrPrivacyPolicyStateDTO {
  readonly tenantId: number;
  readonly environment: MarketingQrPolicyEnvironment;
  readonly policyRevisionKey: string;
  readonly approvedRetentionDays: number | null;
  readonly approvedCustomMaxDays: number | null;
  readonly approvedTechnicalMaxDays: number | null;
  readonly approvedAtUtc: string | null;
  readonly activatedAtUtc: string | null;
  readonly deactivatedAtUtc: string | null;
  readonly purgeState: MarketingQrPurgeState;
}

/** Compile-time / wire anchor for externalRevenueState (EXTERNAL_UNPROVEN). */
export type MarketingQrExternalRevenueStateLiteral = MarketingQrExternalRevenueState;