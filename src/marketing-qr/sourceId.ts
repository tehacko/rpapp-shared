/**
 * Opaque Marketing QR sourceId helpers (EF2 / G5 / G9).
 * Canonical form: 26-char uppercase RFC 4648 Base32 unpadded (alphabet A–Z, 2–7).
 * UUID/ULID are prohibited as externally used source identity.
 */

/** Canonical regex — lower-case, 0/1/8/9, `=`, whitespace rejected. */
export const MARKETING_QR_SOURCE_ID_REGEX = /^[A-Z2-7]{26}$/;

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function isCanonicalMarketingQrSourceId(value: unknown): value is string {
  return typeof value === 'string' && MARKETING_QR_SOURCE_ID_REGEX.test(value);
}

/**
 * Encode exactly 16 entropy bytes → 26-char uppercase Base32 (RFC 4648 unpadded).
 * 128 bits → 25 full 5-bit groups + 1 final group (3 data bits + 2 zero pad bits).
 * Matches MarketingQrSourceIdGenerator contract; shared for validation/tests.
 */
export function encodeMarketingQrSourceIdFromBytes(bytes: Uint8Array): string {
  if (!(bytes instanceof Uint8Array) || bytes.length !== 16) {
    throw new Error(
      'encodeMarketingQrSourceIdFromBytes: requires exactly 16 bytes (128-bit entropy)',
    );
  }

  let bitBuffer = 0;
  let bitCount = 0;
  let out = '';

  for (let i = 0; i < bytes.length; i += 1) {
    bitBuffer = (bitBuffer << 8) | bytes[i]!;
    bitCount += 8;
    while (bitCount >= 5) {
      bitCount -= 5;
      const index = (bitBuffer >>> bitCount) & 0x1f;
      out += BASE32_ALPHABET[index]!;
    }
  }

  if (bitCount > 0) {
    const index = (bitBuffer << (5 - bitCount)) & 0x1f;
    out += BASE32_ALPHABET[index]!;
  }

  if (out.length !== 26) {
    throw new Error(
      `encodeMarketingQrSourceIdFromBytes: expected 26 symbols, got ${out.length}`,
    );
  }
  if (!isCanonicalMarketingQrSourceId(out)) {
    throw new Error('encodeMarketingQrSourceIdFromBytes: produced non-canonical sourceId');
  }
  return out;
}