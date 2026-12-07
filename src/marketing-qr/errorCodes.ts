/**
 * Marketing QR API error codes (G10 / G17 / EF2).
 * Package has no Zod — const union + type guard for clients.
 */

export const MARKETING_QR_API_ERROR_CODES = [
  'WINDOW_DAYS_INVALID',
  'WINDOW_DAYS_BLOCKED',
  'SELECTION_CONTAINS_BLOCKED',
  'GUEST_SESSION_NOT_QUALIFIABLE',
  'UNKNOWN_SESSION',
  'SESSION_NOT_QUALIFIABLE',
  'CROSS_TENANT',
  'INVALID_SOURCE',
  'INACTIVE_SOURCE',
  'UNSAFE_DESTINATION',
  'RETENTION_BLOCKED',
  'CONSENT_REQUIRED',
  'CONSENT_REFUSED',
  'CONSENT_REVOKED',
  'MARKETING_QR_SOURCE_ID_COLLISION',
] as const;

export type MarketingQrApiErrorCode = (typeof MARKETING_QR_API_ERROR_CODES)[number];

export function isMarketingQrApiErrorCode(value: unknown): value is MarketingQrApiErrorCode {
  return (
    typeof value === 'string' &&
    (MARKETING_QR_API_ERROR_CODES as readonly string[]).includes(value)
  );
}