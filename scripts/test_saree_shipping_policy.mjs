import assert from 'assert';
import {
    calculateDeliveryCharge,
    validateDeliverySettings,
    INITIAL_DELIVERY_SETTINGS,
    INITIAL_SAREE_TIER_CONFIG,
    getSareeTierLabels,
    formatCustomerShippingSummary
} from '../src/utils/deliveryUtils.js';

console.log('--- Running Configurable Saree Shipping Policy Acceptance Tests ---');

const tierSettings = {
    ...INITIAL_DELIVERY_SETTINGS,
    isEnabled: true,
    shippingPolicyMode: 'saree_tier',
    jewelsFreeDeliveryThreshold: 5000,
    drapesFreeDeliveryThreshold: 10000,
    sareeTierConfig: {
        ...INITIAL_SAREE_TIER_CONFIG,
        isEnabled: true,
        flatThreshold: 4,
        inactiveFallback: 'courier_quote'
    }
};

const makeSarees = (qty, unitPrice = 500) => (
    qty === 0
        ? []
        : [{ id: 's-1', title: 'Silk Item', store: 'drapes', price: unitPrice, quantity: qty }]
);

// 1. All 4 reference states at quantities 0, 1, 2, 3, 4, 5, 10
const expectedMatrix = {
    'Tamil Nadu': { 0: 0, 1: 30, 2: 60, 3: 90, 4: 100, 5: 100, 10: 100 },
    'Kerala': { 0: 0, 1: 50, 2: 100, 3: 150, 4: 120, 5: 120, 10: 120 },
    'Karnataka': { 0: 0, 1: 50, 2: 100, 3: 150, 4: 120, 5: 120, 10: 120 },
    'Andhra Pradesh': { 0: 0, 1: 80, 2: 160, 3: 240, 4: 150, 5: 150, 10: 150 }
};

for (const [state, qtyMap] of Object.entries(expectedMatrix)) {
    for (const [qtyStr, expected] of Object.entries(qtyMap)) {
        const qty = Number(qtyStr);
        const items = makeSarees(qty, 500);
        const res = calculateDeliveryCharge(state, qty * 500, tierSettings, items);
        assert.strictEqual(
            res.charge,
            expected,
            `${state} qty ${qty} expected ₹${expected}, got ₹${res.charge}`
        );
        assert.strictEqual(res.isQuotePending, false);
    }
}
console.log('✔ All 4 reference states passed at quantities 0, 1, 2, 3, 4, 5, 10');

// 2. Repeated units of same product & split rows
const splitRows = [
    { id: 's-1', title: 'Weave A', store: 'drapes', price: 500, quantity: 2 },
    { id: 's-2', title: 'Weave B', store: 'drapes', price: 500, quantity: 2 }
];
const splitRes = calculateDeliveryCharge('Kerala', 2000, tierSettings, splitRows);
assert.strictEqual(splitRes.sareeCount, 4);
assert.strictEqual(splitRes.charge, 120, '4 sarees across 2 rows in Kerala must charge flat ₹120 once');

// 3. Configurable threshold boundary (t = 5)
const t5Settings = {
    ...tierSettings,
    sareeTierConfig: { ...tierSettings.sareeTierConfig, flatThreshold: 5 }
};
assert.strictEqual(getSareeTierLabels(5).perSareeLabel, '1 to 4 per saree');
assert.strictEqual(getSareeTierLabels(5).flatTotalLabel, '5 or more flat');
assert.strictEqual(calculateDeliveryCharge('Tamil Nadu', 2000, t5Settings, makeSarees(4)).charge, 120, 't=5: q=4 -> 4*30=120');
assert.strictEqual(calculateDeliveryCharge('Tamil Nadu', 2500, t5Settings, makeSarees(5)).charge, 100, 't=5: q=5 -> flat 100');
console.log('✔ Configurable flat-rate boundary (t=4 and t=5) passed');

// 4. Other states -> Quote Pending & Quote Confirmed
const pendingRes = calculateDeliveryCharge('Maharashtra', 1500, tierSettings, makeSarees(3));
assert.strictEqual(pendingRes.quoteRequired, true);
assert.strictEqual(pendingRes.isQuotePending, true);
assert.strictEqual(pendingRes.charge, null, 'Unquoted Other state must NOT be ₹0 free');

const confirmedRes = calculateDeliveryCharge(
    'Maharashtra',
    1500,
    tierSettings,
    makeSarees(3),
    { status: 'confirmed', amount: 200 }
);
assert.strictEqual(confirmedRes.isQuotePending, false);
assert.strictEqual(confirmedRes.charge, 200, 'Confirmed courier quote must apply ₹200');
console.log('✔ Other states quote pending and quote confirmed tests passed');

// 5. Inactive rule fallback & global disable
const inactiveRuleSettings = {
    ...tierSettings,
    sareeTierConfig: {
        ...tierSettings.sareeTierConfig,
        stateRules: {
            ...tierSettings.sareeTierConfig.stateRules,
            'Tamil Nadu': { isActive: false, perSareeRate: 30, flatTotal: 100 }
        }
    }
};
const inactiveRes = calculateDeliveryCharge('Tamil Nadu', 1000, inactiveRuleSettings, makeSarees(2));
assert.strictEqual(inactiveRes.isQuotePending, true, 'Disabling a state rule must NOT silently mean free shipping');

const globalDisabled = { ...tierSettings, isEnabled: false };
assert.strictEqual(calculateDeliveryCharge('Tamil Nadu', 1000, globalDisabled, makeSarees(2)).charge, 0, 'Global disable sets ₹0');
console.log('✔ Inactive rule fallback and global disable tests passed');

// 6. Free shipping override & mixed cart (no duplicate base fee)
const freeSareeRes = calculateDeliveryCharge('Kerala', 10500, tierSettings, makeSarees(3, 3500));
assert.strictEqual(freeSareeRes.charge, 0, 'Saree subtotal >= 10000 waives saree shipping');

const mixedItems = [
    { id: 's-1', title: 'Silk Saree', store: 'drapes', price: 2000, quantity: 2 }, // 4000
    { id: 'j-1', title: 'Gold Ring', store: 'jewels', price: 1500, quantity: 1 }  // 1500
];
const mixedRes = calculateDeliveryCharge('Tamil Nadu', 5500, tierSettings, mixedItems);
assert.strictEqual(mixedRes.charge, 60, 'Mixed cart with saree tier must not stack legacy base fee onto 2*30=60');
console.log('✔ Free shipping override and mixed-cart non-stacking tests passed');

// 7. Validation checks (threshold < 2, duplicate state aliases)
assert.strictEqual(
    validateDeliverySettings({
        ...tierSettings,
        sareeTierConfig: { ...tierSettings.sareeTierConfig, flatThreshold: 1 }
    }).isValid,
    false,
    'Threshold < 2 rejected'
);
assert.strictEqual(
    validateDeliverySettings({
        ...tierSettings,
        sareeTierConfig: {
            ...tierSettings.sareeTierConfig,
            stateRules: {
                'Tamil Nadu': { isActive: true, perSareeRate: 30, flatTotal: 100 },
                'TN': { isActive: true, perSareeRate: 40, flatTotal: 110 }
            }
        }
    }).isValid,
    false,
    'Duplicate state alias rejected'
);
assert.ok(formatCustomerShippingSummary(tierSettings).includes('1 to 3 per saree'));
console.log('✔ Validation and customer shipping summary tests passed');
console.log('--- ALL SAREE SHIPPING POLICY TESTS PASSED ---');
