/**
 * Shared Types
 * 
 * Database models, API contracts, and type definitions
 * used across kiosk, admin, and backend applications.
 */

import type { LocalizedNameMap, LocalizedTextMap } from './labels/localizedNameMap.js';

// ===== Transaction & Receipt Status Enums =====

export enum TransactionStatus {
  INITIATED = 'INITIATED',
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  AWAITING_CASH_CONFIRMATION = 'AWAITING_CASH_CONFIRMATION',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
  TIMEOUT = 'TIMEOUT'
}

export enum ReceiptType {
  PLAIN = 'PLAIN',
  INVOICE = 'INVOICE',
  PROFORMA = 'PROFORMA'
}

export enum TenantStatus {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE',
  DEACTIVATED = 'DEACTIVATED',
  DELETED = 'DELETED',
}

export enum KioskStatus {
  ACTIVE = 'ACTIVE',
  DEACTIVATED = 'DEACTIVATED',
  DELETED = 'DELETED',
}

export enum ProductStatus {
  ACTIVE = 'ACTIVE',
  DEACTIVATED = 'DEACTIVATED',
  DELETED = 'DELETED',
}

export enum LegalBasis {
  LEGAL_OBLIGATION = 'LEGAL_OBLIGATION',
  CONTRACT = 'CONTRACT',
  LEGITIMATE_INTEREST = 'LEGITIMATE_INTEREST',
  CONSENT = 'CONSENT',
}

export enum RetentionClass {
  STATUTORY = 'STATUTORY',
  GOVERNANCE = 'GOVERNANCE',
  RUNTIME = 'RUNTIME',
}

export interface OffboardingDecisionDTO {
  tenantId: number;
  tenantCode: string;
  legalBasis: LegalBasis;
  retentionClass: RetentionClass;
  exportAcknowledged: boolean;
  legalHoldApplied: boolean;
  decidedAt: string;
}

/**
 * Dual list price row (ProductPrice projection) for catalog UIs.
 * When present, prefer the row matching checkout session currency.
 */
export interface CatalogProductPriceRow {
  readonly currency: string;
  readonly amountMajor: number;
}

// Base Product interface (global product data)
export interface Product {
  id: number;
  name: string;
  /** Optional per-locale display-name overrides; omit/null = use `name`. */
  nameLocales?: LocalizedNameMap | null;
  price: number;
  /**
   * Optional ProductPrice rows by currency. Checkout/list UIs prefer the row
   * matching session currency via `resolveCatalogUnitPriceMajor`.
   */
  prices?: readonly CatalogProductPriceRow[] | null;
  description: string;
  /** Optional per-locale description overrides; omit/null = use `description`. */
  descriptionLocales?: LocalizedTextMap | null;
  /**
   * Customer PWA path segment for product detail:
   * `/{tenantCode}/{storeCode}/{slug}` — omit/null when API has not projected it yet.
   */
  slug?: string | null;
  image?: string;
  imageUrl?: string;
  thumbnailUrl?: string | null;
  galleryVersion?: number;
  clickedOn: number;
  qrCodesGenerated: number;
  numberOfPurchases: number;
  createdAt: string;
  updatedAt: string;
}

export interface CatalogImageFocal {
  focalPointX?: number | null;
  focalPointY?: number | null;
  cropZoom?: number | null;
}

/** Slim variant row for kiosk/customer catalog UIs and public variant list API. */
export interface CatalogVariantSummary extends CatalogImageFocal {
  id: number;
  name: string;
  /**
   * Customer PWA path segment (flat Spec Lock):
   * `/{tenantCode}/{storeCode}/{slug}` — omit/null when API has not projected it yet.
   */
  slug?: string | null;
  price: number;
  /** Optional dual list prices (ProductPrice) matching session currency. */
  prices?: readonly CatalogProductPriceRow[] | null;
  quantityInStock: number;
  active: boolean;
  /** Spec Lock G4 — preferred Detail URL when product has multiple variants. */
  isDominant?: boolean;
  barcode?: string;
  thumbnailUrl: string;
  imageUrl?: string;
}

// Kiosk-specific product data (what customers see)
export interface KioskProduct extends Product, CatalogImageFocal {
  quantityInStock: number;
  kioskClickedOn: number;
  kioskNumberOfPurchases: number;
  categoryId?: number | null;
  thumbnailUrl?: string | null;
  variants?: CatalogVariantSummary[];
  variantCount?: number;
}

export type SalesPointOperationalMode = 'PRODUCTS' | 'DONATION';

/**
 * Canonical product collection mode (Transaction / payment / admin / customer).
 * Alias `SalesPointProductCollectionMode` kept for existing sales-point call sites.
 */
export type ProductCollectionMode = 'PAY_AT_KIOSK' | 'PREPAY_COLLECT_LATER';

export type SalesPointProductCollectionMode = ProductCollectionMode;

/**
 * Fulfillment modality — orthogonal to {@link ProductCollectionMode}.
 * BAN: do not overload ProductCollectionMode with SHIPPING.
 * Expand-first M1 default PICKUP; SHIPPING paths require shippingLightEnabled.
 */
export type OrderFulfillmentMode = 'PICKUP' | 'SHIPPING';

export type SalesPointInteractionMode = 'CUSTOMER_FACING' | 'STAFF_OPERATED';

/** Explicit public storefront presence — STOREFRONT only after F12 ONLINE_ONLY purge. */
export type SalesPointCustomerPresence = 'STOREFRONT';

/**
 * Product commerce affinity (default PHYSICAL).
 * Independent of SalesPoint.customerPresence.
 */
export type ProductSalesChannel = 'PHYSICAL' | 'ESHOP' | 'BOTH';

/**
 * Order commerce channel on Transaction + OrderFulfillment.
 * Never reuse Transaction.channel (KIOSK|WEB|APP|API).
 */
export type OrderCommerceChannel = 'SALES_POINT' | 'ESHOP';

/** Stable publish-gate codes for Obchody directory eligibility (Wave 6 + Wave 5 org/live). */
export type CustomerDirectoryPublishGateCode =
  | 'STRUCTURAL'
  | 'STOCK'
  | 'PAY_READY'
  | 'PRODUCT'
  | 'SALES_POINT'
  | 'BANK_METHOD'
  | 'METHOD_READINESS'
  | 'ORG_APPROVAL'
  | 'TENANT_LIVE'
  | 'STORE_POLICIES'
  /** Tenant.salesMethod still UNSET — blocks go-live until PHYSICAL|ESHOP|BOTH. */
  | 'SALES_METHOD'
  /** E-shop pay-ready fail-closed (settlement BA + PRODUCT_ONLY|BOTH + bankTransfer/gateway). */
  | 'ESHOP_PAY_NOT_READY'
  /** Hub unpublished — stay-live / customer listable; not a first-go-live blocker. */
  | 'ESHOP_NOT_PUBLISHED'
  /** Zero Obchody-listable PRODUCTS SPs while physical limb required for stay-live. */
  | 'PHYSICAL_PRESENCE_MISSING';

/** REQUIRED per-SP Obchody eligibility on admin list/detail responses. */
export interface CustomerDirectorySalesPointEligibility {
  readonly salesPointId: number;
  readonly listable: boolean;
  readonly listedAt: string | null;
  readonly hasPublishablePay: boolean;
  readonly failedPublishGates: readonly CustomerDirectoryPublishGateCode[];
  readonly stickyOos: boolean;
  readonly delistRisk: boolean;
}

export interface SalesPoint {
  id: number;
  code?: string | null;
  name: string;
  /** Optional per-locale display-name overrides; null when none stored. */
  nameLocales?: LocalizedNameMap | null;
  description?: string;
  /** Optional per-locale description overrides; null when none stored. */
  descriptionLocales?: LocalizedTextMap | null;
  /** Optional short card subtitle; null when unset. Max 35 via API. */
  subtitle?: string | null;
  /** WGS84 latitude; null when unset. */
  lat?: number | null;
  /** WGS84 longitude; null when unset. */
  lng?: number | null;
  /** Required-on-read public storefront presence (sole storefront signal). */
  customerPresence: SalesPointCustomerPresence;
  isActive: boolean;
  defaultVatRate?: number | null;
  lastHeartbeat?: string | null;
  salesPointOperationalMode: SalesPointOperationalMode;
  salesPointInteractionMode?: SalesPointInteractionMode;
  defaultProductCollectionMode?: SalesPointProductCollectionMode;
  productBankAccountId?: string | null;
  donationBankAccountId?: string | null;
  /** SINGLE | MULTI — cascade-validated against tenant allow-list + entitlement. */
  currencyAcceptanceMode?: 'SINGLE' | 'MULTI';
  acceptedCurrencies?: readonly string[];
  cardPresentLocationId?: string | null;
  /** Side-table SalesPointImage present (admin list enrichment). */
  hasImage?: boolean;
  /** REQUIRED Obchody eligibility on admin SP list/detail responses. */
  directoryEligibility: CustomerDirectorySalesPointEligibility;
  /**
   * Active SYSTEM_SALES_POINT Marketing QR opaque sourceId when present.
   * Null/omit when no active system source — Admin falls back to store landing.
   */
  systemMarketingQrSourceId?: string | null;
  /** Optional signed/auth stream hint — not a Prisma column. */
  imageUrl?: string | null;
  thumbnailUrl?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: number;
  email: string;
  name?: string;
  firstContactAt: string;
  purchasesRequested: number;
  purchasesCompleted: number;
  totalSpent: number;
}

export interface KioskInventory {
  id: number;
  kioskId: number;
  productId: number;
  quantityInStock: number;
  active: boolean;
  clickedOn: number;
  qrCodesGenerated: number;
  numberOfPurchases: number;
  lastRestocked?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: number;
  kioskId: number;
  customerId: number;
  productId?: number;
  requestedAt: string;
  completedAt?: string;
  status: TransactionStatus;
  amount: number;
  paymentId?: string;
  qrCodeData?: string;
  variableSymbol?: string;
  receiptType: ReceiptType;
  bankTransferTransactionId?: string;
  lastBankCheckAt?: string;
  bankCheckCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  product: KioskProduct;
  quantity: number;
  variantId?: number | null;
  variant?: { id: number; name?: string };
  /** Frozen sale line from payment-status (G14/G39) — never live catalog. */
  productNameSnapshot?: string;
  unitAmountSnapshot?: number;
  lineAmountSnapshot?: number;
}

export interface Cart {
  items: CartItem[];
  totalAmount: number;
  totalItems: number;
}

/**
 * Post-kiosk QR handoff v3 - shared classifier types (Phase 6 contract train).
 *
 * Mirrors the backend domain enums in
 * `up-backend/src/domain/entities/Transaction.ts`. Kept as string literal
 * unions in the shared package so consumers (kiosk + customer) do not
 * depend on the backend's domain layer.
 */
export type TxPurposeType = 'PRODUCT_PURCHASE' | 'DONATION';
export type TxFlowType = 'POST_KIOSK' | 'PHONE_FIRST';
export type TxEntryChannel =
  | 'KIOSK_QR'
  | 'DIRECT_LINK'
  | 'RESOLVER'
  | 'SHARED_LINK'
  | 'PHONE_FIRST_PWA'
  | 'POST_KIOSK_PWA';

export interface PaymentData {
  productId: number;
  productName: string;
  amount: number;
  customerEmail: string;
  qrCode: string;
  paymentId: string;
  /** ISO 4217 from payment/session when known (W15 receipt writers). */
  currency?: string;
  status?: TransactionStatus;
  /** Bank-rail VS when allocated (FR-34 / AC-20) — display aid beside QR. */
  variableSymbol?: string | null;
  /** Plaintext Crockford guest access code when freshly minted (AC-20). */
  guestAccessCode?: string | null;
  /** Frozen sale line from payment-status (G14/G39). */
  productNameSnapshot?: string;
  unitAmountSnapshot?: number;
  lineAmountSnapshot?: number;
  receiptSnapshotJson?: unknown;
  /**
   * Post-kiosk QR handoff token (raw, opaque), included when the backend
   * issued a handoff for the completed transaction. See
   * `up-backend/docs/CUSTOMER/CUSTOMER_PWA.md`.
   */
  postKioskHandoffToken?: string;
  /**
   * Tenant customer PWA base URL when a post-kiosk handoff was issued —
   * used by the kiosk to build the success QR without calling the fallback.
   */
  postKioskCustomerFrontendUrl?: string;
}

export interface MultiProductPaymentData {
  items: CartItem[];
  totalAmount: number;
  customerEmail: string;
  qrCode: string;
  paymentId: string;
  /** ISO 4217 from payment/session when known (W15 receipt writers). */
  currency?: string;
  status?: TransactionStatus;
  /** Bank-rail VS when allocated (FR-34 / AC-20) — display aid beside QR. */
  variableSymbol?: string | null;
  /** Plaintext Crockford guest access code when freshly minted (AC-20). */
  guestAccessCode?: string | null;
  /** See `PaymentData.postKioskHandoffToken`. */
  postKioskHandoffToken?: string;
  /** See `PaymentData.postKioskCustomerFrontendUrl`. */
  postKioskCustomerFrontendUrl?: string;
  receiptSnapshotJson?: unknown;
}

export interface AdminProduct extends Product {
  quantityInStock?: number;
  active?: boolean; // Visibility status for specific kiosk (from KioskInventory)
  isActive?: boolean; // Product lifecycle — false when deactivated in admin
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface KioskRuntimeStatus {
  id: number;
  name: string;
  online: boolean;
  lastSeen: Date;
  salesToday: number;
}

// WebSocket message type
export type WebSocketMessage = {
  type: string;
  kioskId?: number;
  timestamp?: string;
  [key: string]: any;
};

export type ScreenType =
  | 'products'
  | 'payment'
  | 'confirmation'
  | 'pickup-ticket'
  | 'admin-login'
  | 'admin-dashboard'
  | 'donation-amount'
  | 'donation-project'
  | 'donation-method'
  | 'donation-pay-qr'
  | 'donation-pay-gateway'
  | 'donation-misconfig';

// API Request/Response types
export interface CreateQRPaymentRequest {
  items: Array<{
    productId: number;
    variantId?: number | null;
    quantity: number;
  }>;
  totalAmount?: number; // Optional - validated but calculated from items for security
  customerEmail: string;
  kioskId: number;
  idempotencyKey?: string; // Optional client-provided key for duplicate prevention
  /**
   * Phase 6 contract train: optional classifier fields used by post-kiosk
   * handoff and customer-flow analytics. Defaults applied in the backend
   * (purposeType=`PRODUCT_PURCHASE`).
   */
  purposeType?: TxPurposeType;
  flowType?: TxFlowType;
  entryChannel?: TxEntryChannel;
  donationProjectCode?: string;
  commerceOrderId?: string;
}

export interface CreateQRPaymentResponseData {
  paymentId: string;
  qrCodeData?: string;
  qrAccess?: 'allowed' | 'denied';
  productCollectionMode?: ProductCollectionMode;
  amount: number;
  itemsCount: number;
  /** ISO 4217 when payment/session stamped a currency. */
  currency?: string;
  customerEmail?: string;
  receiptEmailStatus?: 'sent' | 'pending' | 'failed' | 'none'; // Status of receipt email (only in idempotent responses)
  transactionStatus?: TransactionStatus; // Status of existing transaction (only in idempotent responses)
  /** Bank-rail VS when allocated (FR-34 / AC-20). */
  variableSymbol?: string | null;
  /** Plaintext guest access code on fresh mint only (AC-20). */
  guestAccessCode?: string | null;
  commerceOrderId?: string;
}

export interface CreateQRPaymentResponse {
  success: boolean;
  data: CreateQRPaymentResponseData;
  message?: string; // Optional message (e.g., "QR payment already exists (idempotent)")
}

/**
 * @deprecated Legacy lean status sketch — **not** Contract-Public or Contract-Kiosk.
 * - Public Route-1/2: `PublicCustomerPaymentStatus` / `PublicCustomerPaymentStatusDTO`
 * - Kiosk Route-3 device-bound: `KioskPaymentStatusResponseDTO` / `PaymentStatusResponseDTO`
 * See `payment/paymentStatusContracts.ts` and D-023 cutover note.
 * Top-level `customerEmail` is DENY on both DELTA 01 status contracts.
 */
export interface PaymentStatusResponse {
  paymentId: string;
  status: TransactionStatus;
  amount: number;
  customerEmail: string;
  requestedAt: string;
  completedAt?: string;
  qrVisible?: boolean;
}

export interface StartMonitoringRequest {
  paymentId: string;
}

export interface StartMonitoringResponse {
  paymentId: string;
  status: string;
  monitoringStartTime?: number; // Optional: Timestamp (milliseconds) when monitoring started (for backward compatibility)
}

export interface GatewayCreateRequest {
  items: Array<{
    productId: number;
    variantId?: number | null;
    quantity: number;
    price: number;
  }>;
  totalAmount: number;
  customerEmail: string;
  kioskId: number;
  idempotencyKey?: string;
  /** Session / charge currency (ISO 4217). Additive — omit only for legacy clients. */
  currency?: string;
  /** See `CreateQRPaymentRequest` for semantics. */
  purposeType?: TxPurposeType;
  flowType?: TxFlowType;
  entryChannel?: TxEntryChannel;
  donationProjectCode?: string;
  /** UI language (BCP-47 / ISO 639-1) for gateway checkout localization. */
  language?: string;
  commerceOrderId?: string;
}

/**
 * Post-kiosk QR handoff v3 - realtime payload contract (Phase 6).
 *
 * Shape of the `payment_completed` event broadcast over the kiosk
 * realtime channel after a successful first-transition-to-COMPLETED.
 * `postKioskHandoffToken` is present only when the feature is enabled
 * AND `AUTH_CUSTOMER_APP_BASE_URL` is configured.
 */
export interface PaymentCompletedRealtimePayload {
  paymentId: string;
  kioskId?: number;
  amount?: number;
  customerEmail?: string;
  postKioskHandoffToken?: string;
  postKioskCustomerFrontendUrl?: string;
}

/**
 * Post-kiosk QR handoff v3 - kiosk fallback response (Phase 5).
 *
 * Authenticated kiosk pull payload returned by
 * `GET /api/payments/post-kiosk-handoff/:paymentId`.
 */
export interface PostKioskHandoffFallbackResponse {
  paymentId: string;
  postKioskHandoffToken: string;
  expiresAt: string;
  customerFrontendUrl: string;
}

/** Kiosk recovery handoff for failed/timeout payments. */
export interface PostKioskRecoveryHandoffResponse {
  paymentId: string;
  token: string;
  expiresAt: string;
  customerFrontendUrl: string;
}

export interface GatewayCreateResponse {
  paymentId: string;
  gatewayPaymentId: string;
  paymentUrl: string;
  amount: number;
  customerEmail: string;
  kioskId: number;
  /** ISO 4217 charge currency from create/session — additive; required for QR amount display. */
  currency?: string;
  /** Rail-visible reference when provider persists one (often VS) — AC-20. */
  variableSymbol?: string | null;
  /** Plaintext guest access code on fresh mint only (AC-20). */
  guestAccessCode?: string | null;
  commerceOrderId?: string;
}

export interface GatewayStatusResponse {
  paymentId: string;
  externalPaymentUid: string;
  status: string;
  gatewayState: string;
  amount?: number;
  customerEmail?: string;
}

export interface GatewayMethodDescriptor {
  name: string;
  enabled: boolean;
  readinessBlocked?: boolean;
  readinessCode?: string;
}

export interface GatewayMethodsResponse {
  methods: GatewayMethodDescriptor[];
  readinessBlocked?: boolean;
  readinessCode?: string;
}

export interface InventoryUpdateRequest {
  quantityInStock: number;
}

export interface VisibilityToggleRequest {
  visible: boolean;
}

export interface ProductClickRequest {
  kioskId: number;
}


/**
 * Marketing QR HSS wire contracts (G12-G25) live in `./marketing-qr` and are
 * re-exported from the package index / `pi-kiosk-shared/marketing-qr`.
 * Prefer those barrels over duplicating DTOs in this file.
 */
