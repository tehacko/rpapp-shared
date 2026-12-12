/**
 * Marketing QR HSS v1.3 shared contracts (G12–G14, G25–G27).
 * Node-safe — no React.
 */

export {
  EXTERNAL_UNPROVEN,
  pilotUsesExternalTransitions,
  MARKETING_QR_ATTRIBUTION_RESULTS,
  MARKETING_QR_COVERAGE_STATES,
  MARKETING_QR_DESTINATION_TYPES,
  MARKETING_QR_HTTP_RESULTS,
  MARKETING_QR_OBSERVATION_CLASSES,
  MARKETING_QR_POLICY_ENVIRONMENTS,
  MARKETING_QR_PRISMA_REPORT_STATES,
  MARKETING_QR_PROOF_STATES,
  MARKETING_QR_PURGE_STATES,
  MARKETING_QR_REPORT_STATES,
  MARKETING_QR_SOURCE_KINDS,
  isMarketingQrAttributionResult,
  isMarketingQrObservationClass,
  isMarketingQrPrismaReportState,
  isMarketingQrProofState,
  isMarketingQrReportState,
  isMarketingQrSourceKind,
  type MarketingQrAttributionResult,
  type MarketingQrCoverageState,
  type MarketingQrDestinationType,
  type MarketingQrExternalRevenueState,
  type MarketingQrHttpResult,
  type MarketingQrObservationClass,
  type MarketingQrPolicyEnvironment,
  type MarketingQrPrismaReportState,
  type MarketingQrProofState,
  type MarketingQrPurgeState,
  type MarketingQrReportState,
  type MarketingQrSourceKind,
} from './enums.js';

export { toWireAttributionResult, toWireReportState } from './toWireReportState.js';

export {
  encodeMarketingQrSourceIdFromBytes,
  isCanonicalMarketingQrSourceId,
  MARKETING_QR_SOURCE_ID_REGEX,
} from './sourceId.js';

export {
  MARKETING_QR_LANDING_ACTIONS,
  type CreateMarketingQrSourceDTO,
  type MarketingQrContactQualificationDTO,
  type MarketingQrContactQualificationRequestDTO,
  type MarketingQrContactQualificationResponseDTO,
  type MarketingQrCurrencyTotalDTO,
  type MarketingQrDestinationHistoryDTO,
  type MarketingQrExternalHandoffDTO,
  type MarketingQrExternalRevenueStateLiteral,
  type MarketingQrHttpObservationDTO,
  type MarketingQrLandingAction,
  type MarketingQrPrivacyPolicyStateDTO,
  type MarketingQrQualificationStatus,
  type MarketingQrReportBreakdownRowDTO,
  type MarketingQrReportMetricsDTO,
  type MarketingQrSourceDTO,
  type MarketingQrSourceSummaryDTO,
  type MarketingQrTenantSummaryDTO,
  type MarketingQrWindowInput,
  type UpdateMarketingQrDestinationDTO,
} from './dtos.js';

export {
  MARKETING_QR_API_ERROR_CODES,
  isMarketingQrApiErrorCode,
  type MarketingQrApiErrorCode,
} from './errorCodes.js';