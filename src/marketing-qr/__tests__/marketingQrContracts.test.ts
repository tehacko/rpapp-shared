import { describe, expect, it } from '@jest/globals';
import {
  EXTERNAL_UNPROVEN,
  pilotUsesExternalTransitions,
  MARKETING_QR_ATTRIBUTION_RESULTS,
  MARKETING_QR_OBSERVATION_CLASSES,
  MARKETING_QR_PROOF_STATES,
  MARKETING_QR_REPORT_STATES,
  encodeMarketingQrSourceIdFromBytes,
  isCanonicalMarketingQrSourceId,
  isMarketingQrApiErrorCode,
  toWireAttributionResult,
  toWireReportState,
  type CreateMarketingQrSourceDTO,
  type MarketingQrApiErrorCode,
  type MarketingQrAttributionResult,
  type MarketingQrContactQualificationDTO,
  type MarketingQrCurrencyTotalDTO,
  type MarketingQrDestinationHistoryDTO,
  type MarketingQrExternalHandoffDTO,
  type MarketingQrHttpObservationDTO,
  type MarketingQrObservationClass,
  type MarketingQrPrivacyPolicyStateDTO,
  type MarketingQrProofState,
  type MarketingQrReportState,
  type MarketingQrSourceDTO,
  type MarketingQrSourceSummaryDTO,
  type MarketingQrTenantSummaryDTO,
  type MarketingQrWindowInput,
  type UpdateMarketingQrDestinationDTO,
} from '../index.js';

describe('marketingQrContracts', () => {
  it('exports G12/G25 symbols including attribution and EXTERNAL_UNPROVEN', () => {
    expect(EXTERNAL_UNPROVEN).toBe('EXTERNAL_UNPROVEN');
    expect(MARKETING_QR_PROOF_STATES).toContain('PROVEN_PRIMARY');
    expect(MARKETING_QR_OBSERVATION_CLASSES).toEqual([
      'SECURITY_PROBE',
      'BOT',
      'PREFETCH',
      'REPEATED_REQUEST',
      'REAL_REQUEST',
    ]);
    expect(MARKETING_QR_OBSERVATION_CLASSES).not.toContain('UNSAFE_PROBE');
    expect(MARKETING_QR_REPORT_STATES).toEqual([
      'AVAILABLE',
      'N/A',
      'NEMĚŘITELNÉ',
      'BLOCKED',
    ]);
    expect(MARKETING_QR_ATTRIBUTION_RESULTS).toEqual(['PRIMARY', 'ASSIST', 'UNASSIGNED']);
    expect(typeof toWireReportState).toBe('function');
    expect(typeof toWireAttributionResult).toBe('function');
    expect(typeof isCanonicalMarketingQrSourceId).toBe('function');
    expect(typeof encodeMarketingQrSourceIdFromBytes).toBe('function');
    expect(isMarketingQrApiErrorCode('WINDOW_DAYS_INVALID')).toBe(true);
    expect(isMarketingQrApiErrorCode('SELECTION_CONTAINS_BLOCKED')).toBe(true);

    // Type-only anchors — compile if DTO names exist in barrel.
    const _proof: MarketingQrProofState = 'NO_PROOF';
    const _obs: MarketingQrObservationClass = 'REAL_REQUEST';
    const _wire: MarketingQrReportState = 'NEMĚŘITELNÉ';
    const _attr: MarketingQrAttributionResult = 'UNASSIGNED';
    const _err: MarketingQrApiErrorCode = 'CROSS_TENANT';
    const _window: MarketingQrWindowInput = 30;
    void _proof;
    void _obs;
    void _wire;
    void _attr;
    void _err;
    void _window;
    void null as unknown as MarketingQrSourceDTO;
    void null as unknown as CreateMarketingQrSourceDTO;
    void null as unknown as UpdateMarketingQrDestinationDTO;
    void null as unknown as MarketingQrDestinationHistoryDTO;
    void null as unknown as MarketingQrHttpObservationDTO;
    void null as unknown as MarketingQrContactQualificationDTO;
    void null as unknown as MarketingQrSourceSummaryDTO;
    void null as unknown as MarketingQrTenantSummaryDTO;
    void null as unknown as MarketingQrCurrencyTotalDTO;
    void null as unknown as MarketingQrExternalHandoffDTO;
    void null as unknown as MarketingQrPrivacyPolicyStateDTO;
  });

  it('toWireReportState maps Prisma → wire with BLOCKED > NEMĚŘITELNÉ > N/A > AVAILABLE', () => {
    expect(toWireReportState('AVAILABLE')).toBe('AVAILABLE');
    expect(toWireReportState('N_A')).toBe('N/A');
    expect(toWireReportState('NOT_MEASURABLE')).toBe('NEMĚŘITELNÉ');
    expect(toWireReportState('BLOCKED')).toBe('BLOCKED');
    expect(toWireReportState(['AVAILABLE', 'N_A'])).toBe('N/A');
    expect(toWireReportState(['N_A', 'NOT_MEASURABLE'])).toBe('NEMĚŘITELNÉ');
    expect(toWireReportState(['AVAILABLE', 'BLOCKED', 'NOT_MEASURABLE', 'N_A'])).toBe(
      'BLOCKED',
    );
  });

  it('EXTERNAL_UNPROVEN is the sole externalRevenueState literal', () => {
    expect(EXTERNAL_UNPROVEN).toBe('EXTERNAL_UNPROVEN');
    const sample: { externalRevenueState: typeof EXTERNAL_UNPROVEN } = {
      externalRevenueState: EXTERNAL_UNPROVEN,
    };
    expect(sample.externalRevenueState).toBe('EXTERNAL_UNPROVEN');
  });

  it('pilotUsesExternalTransitions is frozen true (G15)', () => {
    expect(pilotUsesExternalTransitions).toBe(true);
  });

  it('isCanonicalMarketingQrSourceId and encode helpers enforce Base32 26-char form', () => {
    expect(isCanonicalMarketingQrSourceId('ABCDEFGHIJKLMNOPQRSTUVWX')).toBe(false); // 24 chars
    expect(isCanonicalMarketingQrSourceId('ABCDEFGHIJKLMNOPQRSTUV2345')).toBe(true);
    expect(isCanonicalMarketingQrSourceId('abcdefghijklmnopqrstuv2345')).toBe(false);
    expect(isCanonicalMarketingQrSourceId('ABCDEFGHIJKLMNOPQRSTUV0189')).toBe(false);
    expect(isCanonicalMarketingQrSourceId(null)).toBe(false);

    const bytes = new Uint8Array(16);
    for (let i = 0; i < 16; i += 1) {
      bytes[i] = i * 17;
    }
    const encoded = encodeMarketingQrSourceIdFromBytes(bytes);
    expect(encoded).toHaveLength(26);
    expect(isCanonicalMarketingQrSourceId(encoded)).toBe(true);
    expect(() => encodeMarketingQrSourceIdFromBytes(new Uint8Array(15))).toThrow(
      /exactly 16 bytes/,
    );
  });

  it('toWireAttributionResult maps proofState per G12 table', () => {
    expect(toWireAttributionResult('PROVEN_PRIMARY')).toBe('PRIMARY');
    expect(toWireAttributionResult('ASSIST_ONLY')).toBe('ASSIST');
    expect(toWireAttributionResult('NO_PROOF')).toBe('UNASSIGNED');
    expect(toWireAttributionResult('TIED_UNRESOLVED')).toBe('UNASSIGNED');
    expect(toWireAttributionResult('POST_CHECKOUT')).toBe('UNASSIGNED');
    expect(toWireAttributionResult('CONSENT_REVOKED')).toBe('UNASSIGNED');
    expect(toWireAttributionResult('ERASED')).toBe('UNASSIGNED');
  });
});