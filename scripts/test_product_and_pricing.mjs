import assert from 'assert';
import {
    calculateSellingPrice,
    deriveDiscountFromSellingPrice,
    formatDiscountDisplay,
    validateProductPricing
} from '../src/utils/pricingUtils.js';
import {
    sortProducts,
    filterProducts,
    getProductUpdatedTimestamp
} from '../src/utils/productUtils.js';
import {
    assertMutationAllowed,
    isProductionFirebaseTarget
} from '../src/utils/envConfig.js';

console.log('--- Running Product, Pricing & Isolation Acceptance Tests ---');

// 1. Pricing calculations
assert.strictEqual(calculateSellingPrice(1000, 10), 900, 'MRP 1000 with 10% discount must equal 900');
assert.strictEqual(calculateSellingPrice(1000, 0), 1000, 'MRP 1000 with 0% discount must equal 1000');

// Direct selling price -> discount derivation -> reload recomputation
const derivedDisc = deriveDiscountFromSellingPrice(1000, 667);
assert.strictEqual(calculateSellingPrice(1000, derivedDisc), 667, 'Reloading derived discount must preserve 667');
assert.strictEqual(formatDiscountDisplay(derivedDisc), '33.3', 'Formatted discount display should be clean');

const derivedFractional = deriveDiscountFromSellingPrice(1299, 999);
assert.strictEqual(
    calculateSellingPrice(1299, derivedFractional),
    999,
    'Fractional derived discount must reproduce exact selling price 999 on reload'
);

// Validation checks
assert.strictEqual(validateProductPricing({ basePrice: 0, discountPercent: 0 }).isValid, false, 'Zero MRP rejected');
assert.strictEqual(validateProductPricing({ basePrice: -100, discountPercent: 0 }).isValid, false, 'Negative MRP rejected');
assert.strictEqual(validateProductPricing({ basePrice: 1000, discountPercent: 100 }).isValid, false, '100% discount (zero price) rejected');
assert.strictEqual(validateProductPricing({ basePrice: 1000, discountPercent: -5 }).isValid, false, 'Negative discount rejected');
assert.strictEqual(
    validateProductPricing({ basePrice: 1000, sellingPrice: 1200, mode: 'sellingPrice' }).isValid,
    false,
    'Selling price > MRP rejected'
);
assert.strictEqual(
    validateProductPricing({ basePrice: NaN, discountPercent: 0 }).isValid,
    false,
    'NaN MRP rejected'
);
const validDirect = validateProductPricing({ basePrice: 1000, sellingPrice: 850, mode: 'sellingPrice' });
assert.strictEqual(validDirect.isValid, true);
assert.strictEqual(validDirect.price, 850);
assert.strictEqual(validDirect.discountPercent, 15);
console.log('✔ Pricing calculation, rounding, and validation tests passed');

// 2. Persisted sorting & legacy fallback
const legacyProduct = { id: 'legacy-1', title: 'Legacy Ring', price: 500 };
assert.strictEqual(getProductUpdatedTimestamp(legacyProduct), 0, 'Legacy product without dates uses stable 0 fallback');

const catalog = [
    legacyProduct,
    { id: 'p-old', title: 'Antique Bangle', artist: 'NG-01', store: 'jewels', category: 'Bangles', price: 2000, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z' },
    { id: 'p-new', title: 'Zari Silk Saree', artist: 'SS-99', store: 'drapes', category: 'Silk Sarees', price: 4500, createdAt: '2026-05-01T00:00:00.000Z', updatedAt: '2026-05-01T00:00:00.000Z' },
    { id: 'p-edited', title: 'Edited Cotton Saree', artist: 'SS-02', store: 'drapes', category: 'Cotton Sarees', price: 1200, createdAt: '2025-12-01T00:00:00.000Z', updatedAt: '2026-11-27T10:00:00.000Z' }
];

const byRecent = sortProducts(catalog, 'recently_updated');
assert.strictEqual(byRecent[0].id, 'p-edited', 'Recently edited product must appear first under Recently Updated');
assert.strictEqual(byRecent[byRecent.length - 1].id, 'legacy-1', 'Legacy product remains at bottom without invented timestamp');

const byNewest = sortProducts(catalog, 'newest_created');
assert.strictEqual(byNewest[0].id, 'p-new', 'Newest created sort uses createdAt');

const byName = sortProducts(catalog, 'name_asc');
assert.strictEqual(byName[0].id, 'p-old', 'Name A-Z puts Antique Bangle first');

const byPriceLow = sortProducts(catalog, 'price_asc');
assert.strictEqual(byPriceLow[0].id, 'legacy-1', 'Price Low-High puts 500 first');

const byPriceHigh = sortProducts(catalog, 'price_desc');
assert.strictEqual(byPriceHigh[0].id, 'p-new', 'Price High-Low puts 4500 first');
console.log('✔ Persisted sorting and legacy fallback tests passed');

// 3. Search & filter on 500+ synthetic products
const largeCatalog = [...catalog];
for (let i = 1; i <= 520; i++) {
    largeCatalog.push({
        id: `syn-${i}`,
        title: `Synthetic Item ${i}`,
        artist: `CODE-${i}`,
        store: i % 2 === 0 ? 'drapes' : 'jewels',
        category: i % 2 === 0 ? 'Silk Sarees' : 'Earrings',
        price: 500 + i,
        createdAt: '2026-02-01T00:00:00.000Z',
        updatedAt: '2026-02-01T00:00:00.000Z'
    });
}
assert.strictEqual(
    filterProducts(largeCatalog, { search: 'SS-99' }).length,
    1,
    'Search by product code must find exact match in 500+ catalog'
);
assert.strictEqual(
    filterProducts(largeCatalog, { storeFilter: 'drapes', categoryFilter: 'Cotton Sarees' }).length,
    1,
    'Store + category filter must narrow down accurately'
);
console.log('✔ Search and filtering across 524 synthetic products passed');

// 4. Environment guard check
assert.strictEqual(
    isProductionFirebaseTarget({ projectId: 'nova-gallery' }),
    true,
    'Production Firebase target detected'
);
assert.strictEqual(
    assertMutationAllowed({ targetConfig: { projectId: 'nova-gallery' }, operation: 'test' }),
    true,
    'Isolated local mode allows local mock mutations'
);
console.log('✔ Environment guard verification passed');
console.log('--- ALL PRODUCT, PRICING & ISOLATION TESTS PASSED ---');
