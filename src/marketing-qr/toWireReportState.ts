import type {
  MarketingQrAttributionResult,
  MarketingQrPrismaReportState,
  MarketingQrProofState,
  MarketingQrReportState,
} from './enums.js';

const PRISMA_TO_WIRE: Readonly<Record<MarketingQrPrismaReportState, MarketingQrReportState>> = {
  AVAILABLE: 'AVAILABLE',
  N_A: 'N/A',
  NOT_MEASURABLE: 'NEMĚŘITELNÉ',
  BLOCKED: 'BLOCKED',
};

/** Wire precedence when several Prisma states apply (G12): BLOCKED > NEMĚŘITELNÉ > N/A > AVAILABLE. */
const WIRE_PRECEDENCE: readonly MarketingQrReportState[] = [
  'BLOCKED',
  'NEMĚŘITELNÉ',
  'N/A',
  'AVAILABLE',
];

/**
 * Map Prisma MarketingQrReportState to shared wire literal.
 * Accepts one state or a set; applies G12 precedence when several apply.
 * Sole spelling authority for AVAILABLE | N/A | NEMĚŘITELNÉ | BLOCKED.
 */
export function toWireReportState(
  input: MarketingQrPrismaReportState | readonly MarketingQrPrismaReportState[],
): MarketingQrReportState {
  const list: readonly MarketingQrPrismaReportState[] = Array.isArray(input)
    ? input
    : [input];
  if (list.length === 0) {
    return 'AVAILABLE';
  }
  const wireSet = new Set<MarketingQrReportState>();
  for (const prisma of list) {
    const mapped = PRISMA_TO_WIRE[prisma];
    if (mapped === undefined) {
      throw new Error(
        `toWireReportState: unknown Prisma report state ${String(prisma)}; expected AVAILABLE|N_A|NOT_MEASURABLE|BLOCKED`,
      );
    }
    wireSet.add(mapped);
  }
  for (const candidate of WIRE_PRECEDENCE) {
    if (wireSet.has(candidate)) {
      return candidate;
    }
  }
  return 'AVAILABLE';
}

/**
 * Map proofState to attributionResult wire literal (G12 mapping table).
 * PROVEN_PRIMARY->PRIMARY, ASSIST_ONLY->ASSIST; all other proof states->UNASSIGNED.
 */
export function toWireAttributionResult(
  proofState: MarketingQrProofState,
): MarketingQrAttributionResult {
  if (proofState === 'PROVEN_PRIMARY') {
    return 'PRIMARY';
  }
  if (proofState === 'ASSIST_ONLY') {
    return 'ASSIST';
  }
  return 'UNASSIGNED';
}