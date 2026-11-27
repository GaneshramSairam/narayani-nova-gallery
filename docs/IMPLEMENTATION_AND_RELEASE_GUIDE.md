# Narayani Gallery — Product Workspace & Configurable Saree Shipping Guide

## 1. Architecture & Focused Modules

- **Environment Isolation & Guard** ([envConfig.js](file:///C:/Users/LENOVO/.gemini/antigravity/scratch/narayanis-nova-gallery/src/utils/envConfig.js), [localDevBackend.js](file:///C:/Users/LENOVO/.gemini/antigravity/scratch/narayanis-nova-gallery/src/services/localDevBackend.js), [dataService.js](file:///C:/Users/LENOVO/.gemini/antigravity/scratch/narayanis-nova-gallery/src/services/dataService.js))
  - Local dev and tests run with `VITE_USE_LOCAL_BACKEND=true` (and default to isolated local mode in dev when unset so missing settings never fall back to production).
  - `assertMutationAllowed()` blocks dev/test writes targeting `nova-gallery` production Firebase unless explicitly authorized in production mode.
  - A visible `LOCAL ISOLATED DEV MODE` banner is shown whenever isolated mode is active.
- **Domain Utilities**
  - [pricingUtils.js](file:///C:/Users/LENOVO/.gemini/antigravity/scratch/narayanis-nova-gallery/src/utils/pricingUtils.js): Shared MRP, discount %, selling price, rounding, and validation across Product Editor, Inline Price Editor, Storefront cards, Cart, Checkout, and Invoices.
  - [productUtils.js](file:///C:/Users/LENOVO/.gemini/antigravity/scratch/narayanis-nova-gallery/src/utils/productUtils.js): Persisted `updatedAt`/`createdAt` sorting (`Recently Updated` default, `Newest Created`, `Name A to Z`, `Price Low to High`, `Price High to Low`), stable legacy fallback, and search/store/category filtering.
  - [deliveryUtils.js](file:///C:/Users/LENOVO/.gemini/antigravity/scratch/narayanis-nova-gallery/src/utils/deliveryUtils.js): Shared shipping engine supporting both `legacy_block` and `saree_tier` policies.
- **Admin UI Components**
  - [ProductWorkspace.jsx](file:///C:/Users/LENOVO/.gemini/antigravity/scratch/narayanis-nova-gallery/src/components/admin/ProductWorkspace.jsx), [ProductEditor.jsx](file:///C:/Users/LENOVO/.gemini/antigravity/scratch/narayanis-nova-gallery/src/components/admin/ProductEditor.jsx), [ProductList.jsx](file:///C:/Users/LENOVO/.gemini/antigravity/scratch/narayanis-nova-gallery/src/components/admin/ProductList.jsx), [InlinePriceEditor.jsx](file:///C:/Users/LENOVO/.gemini/antigravity/scratch/narayanis-nova-gallery/src/components/admin/InlinePriceEditor.jsx), [ProductImageManager.jsx](file:///C:/Users/LENOVO/.gemini/antigravity/scratch/narayanis-nova-gallery/src/components/admin/ProductImageManager.jsx)
  - [ShippingSettingsPanel.jsx](file:///C:/Users/LENOVO/.gemini/antigravity/scratch/narayanis-nova-gallery/src/components/admin/ShippingSettingsPanel.jsx), [ShippingPreview.jsx](file:///C:/Users/LENOVO/.gemini/antigravity/scratch/narayanis-nova-gallery/src/components/admin/ShippingPreview.jsx)

---

## 2. Pricing Rules

- `sellingPrice = roundCurrency(basePrice * (1 - discountPercent / 100))`
- Direct selling-price entry derives `discountPercent` to 4 decimal places so reloading and recomputing preserves the exact intended selling price.
- Zero-price products (`basePrice <= 0` or `sellingPrice <= 0`) and `sellingPrice > basePrice` are rejected.

---

## 3. Shipping Precedence & Business Decisions

1. **Global Delivery Toggle (`isEnabled === false`)**: All orders are ₹0 (`Delivery charges disabled`).
2. **Global Free-Shipping Threshold (`freeDeliveryThreshold > 0`)**: If cart subtotal >= threshold, shipping is ₹0.
3. **Saree Tier Policy (`shippingPolicyMode === 'saree_tier'`)**:
   - Let `q` = total saree units (`store === 'drapes'`) and `t` = `flatThreshold` (default `4`, integer `>= 2`).
   - `q === 0`: Saree shipping = ₹0.
   - `1 <= q < t`: `q * perSareeRate` (Tamil Nadu ₹30, Kerala ₹50, Karnataka ₹50, Andhra Pradesh ₹80).
   - `q >= t`: `flatTotal` applied once (Tamil Nadu ₹100, Kerala ₹120, Karnataka ₹120, Andhra Pradesh ₹150).
   - **Other states / disabled state rule**: Falls back to `courier_quote` (`Courier charge pending confirmation`) or `defaultRate` as configured — disabling a rule never silently means free shipping.
   - **Manual Courier Quote Workflow**: In Checkout, unquoted states create a persisted `Quote Pending` order without requesting payment; Super Admin confirms the quote amount in Orders (`Quote Confirmed`) with admin identity and timestamp.
4. **Store Free-Shipping Thresholds & Mixed Carts**:
   - Jewellery-only orders preserve existing state base rate + jewellery quantity surcharge + `jewelsFreeDeliveryThreshold`.
   - Mixed carts under `saree_tier` compute saree shipping by tier + jewellery quantity surcharge (if enabled), without stacking a duplicate legacy base fee. Each store's free-shipping threshold waives its own component.
5. **Compatibility**:
   - Existing `deliverySettings` default to `shippingPolicyMode: 'legacy_block'` unless explicitly switched to `'saree_tier'` in Shipping Administration.
   - Historical orders retain their `deliveryBreakdown`, `settingsVersion`, and totals unchanged.

---

## 4. Local Startup Instructions

1. Ensure `.env.local` contains `VITE_USE_LOCAL_BACKEND=true`.
2. Start the local dev server: `npm run dev` (serves at `http://127.0.0.1:3000`).
3. Admin login (isolated local synthetic user): `http://127.0.0.1:3000/admin` (`admin@nila.local` / `Nila@123`).
4. Use **Seed 500 Synthetic Products** or **Reset Local DB** in the Admin header to test large catalogs locally.

---

## 5. Proposed Production Release Plan (Do Not Execute Without Separate Approval)

1. **Pre-Release Backups**:
   - Export full Firebase RTDB snapshot (`products`, `orders`, `deliverySettings`, `categories`) to timestamped backup in `data_backup/`.
   - Tag current production commit before merging.
2. **Schema & Compatibility**:
   - No destructive DB migration required: legacy products without `updatedAt` use stable fallback `0`; existing `deliverySettings` remain in `legacy_block` mode until Super Admin enables `saree_tier`.
3. **Deployment Steps** (only after explicit owner authorization):
   - Build production bundle with `VITE_USE_LOCAL_BACKEND=false npm run build`.
   - Deploy hosting bundle (`firebase deploy --only hosting`).
   - Do **not** overwrite live `deliverySettings` automatically; have Super Admin review and explicitly save `saree_tier` rates in `/admin/dashboard`.
4. **Post-Release Smoke Checks**:
   - Verify public storefront loads existing products and categories.
   - Verify historical orders and PDF invoices show original amounts.
   - Verify Admin Product Workspace search, sort, and edit without scroll jump.
   - Verify Shipping Preview matches Checkout for TN/KL/KA/AP and Other states.
5. **Rollback Steps & Limitations**:
   - Hosting rollback: redeploy previous Firebase Hosting release (`firebase hosting:clone` or deploy from tagged baseline commit).
   - Settings rollback: switch `shippingPolicyMode` back to `legacy_block` in Admin or restore `deliverySettings` from pre-release JSON backup.
   - Limitation: Orders created after switching to `saree_tier` retain their recorded `deliveryBreakdown` and totals even if `deliverySettings` is reverted (by design, to preserve historical order integrity).
