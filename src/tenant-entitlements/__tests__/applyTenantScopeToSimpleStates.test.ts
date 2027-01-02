import {
  applyTenantScopeToSimpleStates,
  buildDefaultTenantScopeBaseline,
  inferAllowedPurposesFromSimpleStates,
  inferSurfaceScopeFromSimpleStates,
  isTenantScopeLockedBlock,
  preserveHardOffSimpleStates,
  reinjectExplicitInactiveSimpleStates,
  stripAxisControlledSimpleStates,
} from '../applyTenantScopeToSimpleStates.js';

describe('applyTenantScopeToSimpleStates', () => {
  it('G4: default baseline sets customer_self_collect ON (wizard retirement)', () => {
    const baseline = buildDefaultTenantScopeBaseline();
    expect(baseline.customer_self_collect).toBe('on');
    expect(baseline.scheduled_pickup).toBe('on');
    expect(baseline.staff_pickup_scan).toBe('on');
    expect(baseline.immediate_self_pickup).toBe('on');
  });

  it('maps PRODUCT_ONLY + KIOSK_ONLY to vending on, inventory on, and customer surface off', () => {
    const states = applyTenantScopeToSimpleStates('PRODUCT_ONLY', 'KIOSK_ONLY');
    expect(states.product_vending).toBe('on');
    expect(states.donation).toBe('off');
    expect(states.catalog_administration).toBe('on');
    expect(states.product_barcode_administration).toBe('on');
    expect(states.inventory_management).toBe('on');
    expect(states.surface_kiosk).toBe('on');
    expect(states.surface_customer).toBe('off');
    expect(states.customer_auth_pwa).toBe('off');
    expect(states.payment_rails_strategy).toBe('on');
    expect(states.payment_cash).toBe('on');
    expect(states.payment_reconciliation).toBe('on');
    expect(states.payments_hub_ui).toBe('on');
    expect(states.bank_inbox_claims_api).toBe('off');
    // All service modes on by default (needs wizard retired), FREE included.
    expect(states.scheduled_pickup).toBe('on');
    expect(states.immediate_self_pickup).toBe('on');
    expect(states.staff_pickup_scan).toBe('on');
    expect(states.customer_self_collect).toBe('on');
  });

  it('maps DONATION_ONLY + CUSTOMER_ONLY with donation cluster side effects', () => {
    const states = applyTenantScopeToSimpleStates('DONATION_ONLY', 'CUSTOMER_ONLY');
    expect(states.product_vending).toBe('off');
    expect(states.donation).toBe('off');
    expect(states.catalog_administration).toBe('hardOff');
    expect(states.product_barcode_administration).toBe('hardOff');
    expect(states.analytics_basic).toBe('off');
    expect(states.analytics_overview).toBe('off');
    expect(states.analytics_explore).toBe('off');
    expect(states.pickup_points).toBe('off');
    expect(states.order_pickup_infrastructure).toBe('off');
    expect(states.immediate_self_pickup).toBe('off');
    expect(states.scheduled_pickup).toBe('off');
    expect(states.staff_pickup_scan).toBe('off');
    expect(states.customer_self_collect).toBe('off');
    expect(states.tax_management).toBe('off');
    expect(states.compliance_fiscal_modules).toBe('off');
    expect(states.surface_kiosk).toBe('off');
    expect(states.surface_customer).toBe('on');
    expect(states.customer_auth_pwa).toBe('on');
    expect(states.realtime_device_transport).toBe('on');
  });

  it('allows kiosk + donations only (previously impossible with bundled preset)', () => {
    const states = applyTenantScopeToSimpleStates('DONATION_ONLY', 'KIOSK_ONLY');
    expect(states.donation).toBe('off');
    expect(states.surface_kiosk).toBe('on');
    expect(states.surface_customer).toBe('off');
    expect(states.order_pickup_infrastructure).toBe('off');
    expect(states.staff_pickup_scan).toBe('off');
  });

  it('infers surfaces from axis block states (donation NOT_READY stays off so purposes infer PRODUCT_ONLY)', () => {
    const states = applyTenantScopeToSimpleStates('BOTH', 'BOTH');
    expect(inferAllowedPurposesFromSimpleStates(states)).toBe('PRODUCT_ONLY');
    expect(inferSurfaceScopeFromSimpleStates(states)).toBe('BOTH');
  });

  it('defaults product_barcode_administration on for product purposes (purpose-locked)', () => {
    expect(applyTenantScopeToSimpleStates('BOTH', 'BOTH').product_barcode_administration).toBe('on');
    expect(applyTenantScopeToSimpleStates('PRODUCT_ONLY', 'BOTH').product_barcode_administration).toBe(
      'on',
    );
    expect(applyTenantScopeToSimpleStates('DONATION_ONLY', 'BOTH').product_barcode_administration).toBe(
      'hardOff',
    );
  });

  it('defaults audit_logs_admin_ui OFF in baseline (enable via Feature Policy)', () => {
    expect(applyTenantScopeToSimpleStates('BOTH', 'BOTH').audit_logs_admin_ui).toBe('off');
    expect(applyTenantScopeToSimpleStates('PRODUCT_ONLY', 'CUSTOMER_ONLY').audit_logs_admin_ui).toBe(
      'off',
    );
  });

  /**
   * Package D / D1 — new CONDITIONAL keys present in SIMPLE baseline
   * (placement ≠ runtime ON; defaults stay off/hardOff until Feature Policy).
   */
  it('Package D D1: inventory_operations / audit_intelligence / team_management_core in scope baseline', () => {
    const both = applyTenantScopeToSimpleStates('BOTH', 'BOTH');
    expect(both.inventory_operations).toBe('hardOff');
    expect(both.audit_intelligence).toBe('hardOff');
    expect(both.team_management_core).toBe('off');

    const product = applyTenantScopeToSimpleStates('PRODUCT_ONLY', 'KIOSK_ONLY');
    expect(product.inventory_operations).toBe('hardOff');
    expect(product.audit_intelligence).toBe('hardOff');
    expect(product.team_management_core).toBe('off');

    const donation = applyTenantScopeToSimpleStates('DONATION_ONLY', 'CUSTOMER_ONLY');
    expect(donation.inventory_operations).toBe('hardOff');
    expect(donation.audit_intelligence).toBe('hardOff');
    expect(donation.team_management_core).toBe('off');
    expect(isTenantScopeLockedBlock('inventory_operations', 'DONATION_ONLY', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('inventory_operations', 'PRODUCT_ONLY', 'BOTH')).toBe(false);
    expect(isTenantScopeLockedBlock('audit_intelligence', 'BOTH', 'BOTH')).toBe(false);
    expect(isTenantScopeLockedBlock('team_management_core', 'BOTH', 'BOTH')).toBe(false);
  });

  it('stripAxisControlledSimpleStates removes axis keys only', () => {
    const states = applyTenantScopeToSimpleStates('PRODUCT_ONLY', 'KIOSK_ONLY', {
      analytics_basic: 'off',
      analytics_overview: 'off',
      analytics_explore: 'off',
    });
    const stripped = stripAxisControlledSimpleStates(states);
    expect(stripped.product_vending).toBeUndefined();
    expect(stripped.analytics_basic).toBe('off');
    expect(stripped.analytics_overview).toBe('off');
    expect(stripped.analytics_explore).toBe('off');
  });

  it('preserves explicit donation off or hardOff on BOTH purpose (G3)', () => {
    expect(applyTenantScopeToSimpleStates('BOTH', 'CUSTOMER_ONLY', { donation: 'off' }).donation).toBe(
      'off',
    );
    expect(
      applyTenantScopeToSimpleStates('BOTH', 'CUSTOMER_ONLY', { donation: 'hardOff' }).donation,
    ).toBe('hardOff');
  });

  it('defaults donation off for BOTH (G8 CAP-02 NOT_READY cannot persist ENABLE)', () => {
    expect(applyTenantScopeToSimpleStates('BOTH', 'CUSTOMER_ONLY').donation).toBe('off');
  });

  it('preserves explicit analytics off or hardOff on BOTH purpose', () => {
    expect(
      applyTenantScopeToSimpleStates('BOTH', 'BOTH', { analytics_basic: 'off' }).analytics_basic,
    ).toBe('off');
    expect(
      applyTenantScopeToSimpleStates('BOTH', 'BOTH', { analytics_overview: 'off' }).analytics_overview,
    ).toBe('off');
    expect(
      applyTenantScopeToSimpleStates('BOTH', 'BOTH', { analytics_explore: 'hardOff' }).analytics_explore,
    ).toBe('hardOff');
  });

  it('defaults analytics_basic/overview/explore on for BOTH when not explicitly inactive', () => {
    const states = applyTenantScopeToSimpleStates('BOTH', 'BOTH');
    expect(states.analytics_basic).toBe('on');
    expect(states.analytics_overview).toBe('on');
    expect(states.analytics_explore).toBe('on');
  });
});

describe('isTenantScopeLockedBlock', () => {
  it('locks purpose axis blocks always — allowed purposes dropdown is source of truth', () => {
    expect(isTenantScopeLockedBlock('product_vending', 'BOTH', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('donation', 'BOTH', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('donation', 'DONATION_ONLY', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('product_vending', 'DONATION_ONLY', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('product_vending', 'PRODUCT_ONLY', 'KIOSK_ONLY')).toBe(true);
  });

  it('locks surface axis blocks always — surface scope dropdown is source of truth', () => {
    expect(isTenantScopeLockedBlock('surface_kiosk', 'BOTH', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('surface_customer', 'BOTH', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('surface_kiosk', 'BOTH', 'CUSTOMER_ONLY')).toBe(true);
    expect(isTenantScopeLockedBlock('surface_customer', 'BOTH', 'KIOSK_ONLY')).toBe(true);
  });

  it('locks donation-only cluster blocks when purposes is DONATION_ONLY', () => {
    expect(isTenantScopeLockedBlock('inventory_management', 'DONATION_ONLY', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('loyalty_program', 'DONATION_ONLY', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('promotions_program', 'DONATION_ONLY', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('analytics_basic', 'DONATION_ONLY', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('analytics_overview', 'DONATION_ONLY', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('analytics_explore', 'DONATION_ONLY', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('pickup_points', 'DONATION_ONLY', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('order_pickup_infrastructure', 'DONATION_ONLY', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('immediate_self_pickup', 'DONATION_ONLY', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('scheduled_pickup', 'DONATION_ONLY', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('staff_pickup_scan', 'DONATION_ONLY', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('customer_self_collect', 'DONATION_ONLY', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('catalog_administration', 'DONATION_ONLY', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('product_barcode_administration', 'DONATION_ONLY', 'BOTH')).toBe(
      true,
    );
    expect(isTenantScopeLockedBlock('tax_management', 'DONATION_ONLY', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('compliance_fiscal_modules', 'DONATION_ONLY', 'BOTH')).toBe(true);
  });

  it('keeps product pickup blocks editable for BOTH and PRODUCT_ONLY', () => {
    expect(isTenantScopeLockedBlock('order_pickup_infrastructure', 'BOTH', 'BOTH')).toBe(false);
    expect(isTenantScopeLockedBlock('order_pickup_infrastructure', 'PRODUCT_ONLY', 'BOTH')).toBe(false);
    expect(isTenantScopeLockedBlock('staff_pickup_scan', 'PRODUCT_ONLY', 'KIOSK_ONLY')).toBe(false);
  });

  it('locks inventory when product commerce is allowed (PRODUCT_ONLY or BOTH)', () => {
    expect(isTenantScopeLockedBlock('inventory_management', 'BOTH', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('inventory_management', 'PRODUCT_ONLY', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('inventory_management', 'DONATION_ONLY', 'BOTH')).toBe(true);
  });

  it('locks catalog when product commerce is allowed (PRODUCT_ONLY or BOTH)', () => {
    expect(isTenantScopeLockedBlock('catalog_administration', 'BOTH', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('catalog_administration', 'PRODUCT_ONLY', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('catalog_administration', 'DONATION_ONLY', 'BOTH')).toBe(true);
  });

  it('locks product_barcode_administration when product commerce is allowed (PRODUCT_ONLY or BOTH)', () => {
    expect(isTenantScopeLockedBlock('product_barcode_administration', 'BOTH', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('product_barcode_administration', 'PRODUCT_ONLY', 'BOTH')).toBe(
      true,
    );
    expect(isTenantScopeLockedBlock('product_barcode_administration', 'DONATION_ONLY', 'BOTH')).toBe(
      true,
    );
  });

  it('forces inventory on for BOTH and PRODUCT_ONLY scopes', () => {
    expect(applyTenantScopeToSimpleStates('BOTH', 'BOTH').inventory_management).toBe('on');
    expect(applyTenantScopeToSimpleStates('PRODUCT_ONLY', 'BOTH').inventory_management).toBe('on');
    expect(applyTenantScopeToSimpleStates('DONATION_ONLY', 'BOTH').inventory_management).toBe('off');
  });

  it('forces catalog on for BOTH and PRODUCT_ONLY scopes', () => {
    expect(applyTenantScopeToSimpleStates('BOTH', 'BOTH').catalog_administration).toBe('on');
    expect(applyTenantScopeToSimpleStates('PRODUCT_ONLY', 'BOTH').catalog_administration).toBe('on');
    expect(applyTenantScopeToSimpleStates('DONATION_ONLY', 'BOTH').catalog_administration).toBe('hardOff');
  });

  it('forces product_barcode_administration on for BOTH and PRODUCT_ONLY scopes', () => {
    expect(applyTenantScopeToSimpleStates('BOTH', 'BOTH').product_barcode_administration).toBe('on');
    expect(applyTenantScopeToSimpleStates('PRODUCT_ONLY', 'BOTH').product_barcode_administration).toBe(
      'on',
    );
    expect(applyTenantScopeToSimpleStates('DONATION_ONLY', 'BOTH').product_barcode_administration).toBe(
      'hardOff',
    );
  });

  it('defaults inventory_incidents to hardOff and keeps it independently toggleable when products are sold', () => {
    expect(applyTenantScopeToSimpleStates('BOTH', 'BOTH').inventory_incidents).toBe('hardOff');
    expect(applyTenantScopeToSimpleStates('PRODUCT_ONLY', 'BOTH').inventory_incidents).toBe('hardOff');
    expect(applyTenantScopeToSimpleStates('DONATION_ONLY', 'BOTH').inventory_incidents).toBe('hardOff');
    expect(isTenantScopeLockedBlock('inventory_incidents', 'BOTH', 'BOTH')).toBe(false);
    expect(isTenantScopeLockedBlock('inventory_incidents', 'PRODUCT_ONLY', 'BOTH')).toBe(false);
    expect(isTenantScopeLockedBlock('inventory_incidents', 'DONATION_ONLY', 'BOTH')).toBe(true);
  });

  it('Package D D1: inventory_operations / audit_intelligence / team_management_core scope defaults', () => {
    const both = applyTenantScopeToSimpleStates('BOTH', 'BOTH');
    expect(both.inventory_operations).toBe('hardOff');
    expect(both.audit_intelligence).toBe('hardOff');
    expect(both.team_management_core).toBe('off');

    const productOnly = applyTenantScopeToSimpleStates('PRODUCT_ONLY', 'BOTH');
    expect(productOnly.inventory_operations).toBe('hardOff');
    expect(productOnly.audit_intelligence).toBe('hardOff');
    expect(productOnly.team_management_core).toBe('off');

    const donationOnly = applyTenantScopeToSimpleStates('DONATION_ONLY', 'BOTH');
    // Donation-only locks product inventory chain hardOff; team/audit intelligence stay baseline.
    expect(donationOnly.inventory_operations).toBe('hardOff');
    expect(donationOnly.audit_intelligence).toBe('hardOff');
    expect(donationOnly.team_management_core).toBe('off');
  });

  it('Package E E1: donation_recurring / tenant_ops_automation / restock_alerts scope defaults', () => {
    const both = applyTenantScopeToSimpleStates('BOTH', 'BOTH');
    expect(both.donation_recurring).toBe('hardOff');
    expect(both.tenant_ops_automation).toBe('hardOff');
    expect(both.restock_alerts).toBe('hardOff');
    expect(isTenantScopeLockedBlock('donation_recurring', 'BOTH', 'BOTH')).toBe(false);
    expect(isTenantScopeLockedBlock('tenant_ops_automation', 'BOTH', 'BOTH')).toBe(false);
    expect(isTenantScopeLockedBlock('restock_alerts', 'BOTH', 'BOTH')).toBe(false);

    const productOnly = applyTenantScopeToSimpleStates('PRODUCT_ONLY', 'BOTH');
    expect(productOnly.donation_recurring).toBe('hardOff');
    expect(productOnly.tenant_ops_automation).toBe('hardOff');
    expect(productOnly.restock_alerts).toBe('hardOff');
    expect(isTenantScopeLockedBlock('donation_recurring', 'PRODUCT_ONLY', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('restock_alerts', 'PRODUCT_ONLY', 'BOTH')).toBe(false);

    const donationOnly = applyTenantScopeToSimpleStates('DONATION_ONLY', 'BOTH');
    expect(donationOnly.donation_recurring).toBe('hardOff');
    expect(donationOnly.tenant_ops_automation).toBe('hardOff');
    expect(donationOnly.restock_alerts).toBe('hardOff');
    expect(isTenantScopeLockedBlock('restock_alerts', 'DONATION_ONLY', 'BOTH')).toBe(true);
    expect(isTenantScopeLockedBlock('donation_recurring', 'DONATION_ONLY', 'BOTH')).toBe(false);
  });

  it('eshop default ON (FREE keep-on; shipping part of pack); Pro+ eshop children / SMS / GROWTH children stay off', () => {
    const both = applyTenantScopeToSimpleStates('BOTH', 'BOTH');
    expect(both.eshop).toBe('on');
    expect(both.eshop_stats).toBe('on');
    expect(both.eshop_conversion).toBe('hardOff');
    expect(both.notify_email).toBe('hardOff');
    expect(both.notify_team_chat).toBe('hardOff');
    expect(both.notify_sms).toBe('off');
    expect(both.notify_in_app).toBe('hardOff');
    expect(both.notify_desk_chime).toBe('hardOff');
    expect(both.notify_web_push).toBe('hardOff');
    expect(both.notify_messaging_app).toBe('hardOff');
    expect(both.notify_outbound_webhook).toBe('hardOff');
  });

  it('eshop OPEN and pickup cluster OFF keeps notify_* OPEN instead of HARD_OFF solely because pickup is OFF', () => {
    const eshopOnly = applyTenantScopeToSimpleStates('BOTH', 'BOTH', {
      eshop: 'on',
      order_pickup_infrastructure: 'off',
    });
    expect(eshopOnly.eshop).toBe('on');
    expect(eshopOnly.order_pickup_infrastructure).toBe('off');
    expect(eshopOnly.notify_email).toBe('on');
    expect(eshopOnly.notify_team_chat).toBe('on');
    expect(eshopOnly.notify_in_app).toBe('on');
    expect(eshopOnly.notify_desk_chime).toBe('on');
    expect(eshopOnly.notify_web_push).toBe('on');
    expect(eshopOnly.notify_messaging_app).toBe('on');
    expect(eshopOnly.notify_outbound_webhook).toBe('on');
    expect(eshopOnly.notify_sms).toBe('off');
  });

  it('pickup-cluster OPEN and eshop OFF keeps notify_* OPEN instead of HARD_OFF solely because eshop is OFF', () => {
    const pickupOnly = applyTenantScopeToSimpleStates('BOTH', 'BOTH', {
      eshop: 'off',
      order_pickup_infrastructure: 'on',
    });
    expect(pickupOnly.eshop).toBe('off');
    expect(pickupOnly.order_pickup_infrastructure).toBe('on');
    expect(pickupOnly.notify_email).toBe('on');
    expect(pickupOnly.notify_team_chat).toBe('on');
    expect(pickupOnly.notify_in_app).toBe('on');
    expect(pickupOnly.notify_desk_chime).toBe('on');
    expect(pickupOnly.notify_web_push).toBe('on');
    expect(pickupOnly.notify_messaging_app).toBe('on');
    expect(pickupOnly.notify_outbound_webhook).toBe('on');
    expect(pickupOnly.notify_sms).toBe('off');
  });

  it('keeps GROWTH children HARD_OFF and scheduled_pickup ON on BOTH baseline', () => {
    const both = applyTenantScopeToSimpleStates('BOTH', 'BOTH');
    expect(both.bank_account_providers).toBe('hardOff');
    expect(both.receipt_provider_overrides).toBe('hardOff');
    // Technical baseline — scheduled_pickup stays ON; commercial DENY handles FREE under ENFORCE.
    expect(both.scheduled_pickup).toBe('on');
    expect(isTenantScopeLockedBlock('eshop', 'BOTH', 'BOTH')).toBe(false);
    expect(isTenantScopeLockedBlock('bank_account_providers', 'BOTH', 'BOTH')).toBe(false);
    expect(isTenantScopeLockedBlock('receipt_provider_overrides', 'BOTH', 'BOTH')).toBe(false);
  });

  it('defaults incident_centre_ui to hardOff (commercial Události; not DEFAULT_OFF_ROLLOUT)', () => {
    expect(applyTenantScopeToSimpleStates('BOTH', 'BOTH').incident_centre_ui).toBe('hardOff');
    expect(applyTenantScopeToSimpleStates('PRODUCT_ONLY', 'CUSTOMER_ONLY').incident_centre_ui).toBe(
      'hardOff',
    );
    expect(applyTenantScopeToSimpleStates('DONATION_ONLY', 'CUSTOMER_ONLY').incident_centre_ui).toBe(
      'hardOff',
    );
    expect(isTenantScopeLockedBlock('incident_centre_ui', 'BOTH', 'BOTH')).toBe(false);
  });
});

describe('reinjectExplicitInactiveSimpleStates', () => {
  it('re-injects analytics_basic/overview/explore off/hardOff after axis strip', () => {
    const source = applyTenantScopeToSimpleStates('BOTH', 'BOTH', {
      analytics_basic: 'hardOff',
      analytics_overview: 'hardOff',
      analytics_explore: 'off',
    });
    const stripped = stripAxisControlledSimpleStates(source, {
      allowedPurposes: 'BOTH',
      surfaceScope: 'BOTH',
    });
    const reinjected = reinjectExplicitInactiveSimpleStates(stripped, source);
    expect(reinjected.analytics_basic).toBe('hardOff');
    expect(reinjected.analytics_overview).toBe('hardOff');
    expect(reinjected.analytics_explore).toBe('off');
  });
});

describe('preserveHardOffSimpleStates', () => {
  it('keeps analytics hardOff when implications soften to off', () => {
    const preserved = preserveHardOffSimpleStates(
      {
        analytics_basic: 'off',
        analytics_overview: 'off',
        analytics_explore: 'off',
        donation: 'off',
      },
      {
        analytics_basic: 'hardOff',
        analytics_overview: 'hardOff',
        analytics_explore: 'hardOff',
        donation: 'hardOff',
      },
    );
    expect(preserved.analytics_basic).toBe('hardOff');
    expect(preserved.analytics_overview).toBe('hardOff');
    expect(preserved.analytics_explore).toBe('hardOff');
    expect(preserved.donation).toBe('hardOff');
  });
});

describe('G8 closed cells stay off after applyTenantScopeToSimpleStates', () => {
  // CAP-06 / CAP-08 / CAP-14 production READY — pickup ops + self-collect may persist ON.
  const G8_PARTIAL_ONLY_BLOCK_KEYS = [
    'donation',
    'bank_inbox_claims_api',
    'tenant_brand_kit',
    'permission_management_rbac',
    'admin_mfa',
    'admin_notifications',
  ] as const;

  it.each(G8_PARTIAL_ONLY_BLOCK_KEYS)(
    'BOTH+BOTH does not persist %s as on',
    (blockKey) => {
      const states = applyTenantScopeToSimpleStates('BOTH', 'BOTH');
      expect(states[blockKey]).not.toBe('on');
    },
  );

  it('notify OR-parent contract cannot reopen CAP-02 donation after lock-1 clamp', () => {
    const pickupOnly = applyTenantScopeToSimpleStates('BOTH', 'BOTH', {
      eshop: 'off',
      order_pickup_infrastructure: 'on',
      donation: 'on',
    });
    expect(pickupOnly.donation).not.toBe('on');
    expect(pickupOnly.notify_email).toBe('on');
  });
});
