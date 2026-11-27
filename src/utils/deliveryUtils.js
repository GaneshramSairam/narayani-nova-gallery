import { resolveProductStore } from './storeConstants.js';

// Canonical list of all 28 Indian States and 8 Union Territories
export const INDIAN_STATES_AND_UTS = [
    // 28 States
    "Andhra Pradesh",
    "Arunachal Pradesh",
    "Assam",
    "Bihar",
    "Chhattisgarh",
    "Goa",
    "Gujarat",
    "Haryana",
    "Himachal Pradesh",
    "Jharkhand",
    "Karnataka",
    "Kerala",
    "Madhya Pradesh",
    "Maharashtra",
    "Manipur",
    "Meghalaya",
    "Mizoram",
    "Nagaland",
    "Odisha",
    "Punjab",
    "Rajasthan",
    "Sikkim",
    "Tamil Nadu",
    "Telangana",
    "Tripura",
    "Uttar Pradesh",
    "Uttarakhand",
    "West Bengal",

    // 8 Union Territories
    "Andaman and Nicobar Islands",
    "Chandigarh",
    "Dadra and Nagar Haveli and Daman and Diu",
    "Delhi",
    "Jammu and Kashmir",
    "Ladakh",
    "Lakshadweep",
    "Puducherry"
];

// Common variations and abbreviations mapped to canonical state names
const STATE_ALIAS_MAP = {
    "tn": "Tamil Nadu",
    "tamilnadu": "Tamil Nadu",
    "tamil nadu": "Tamil Nadu",
    "kl": "Kerala",
    "kerala": "Kerala",
    "ka": "Karnataka",
    "karnataka": "Karnataka",
    "ap": "Andhra Pradesh",
    "andhra": "Andhra Pradesh",
    "andhra pradesh": "Andhra Pradesh",
    "ts": "Telangana",
    "telangana": "Telangana",
    "mh": "Maharashtra",
    "maharashtra": "Maharashtra",
    "dl": "Delhi",
    "new delhi": "Delhi",
    "nct of delhi": "Delhi",
    "delhi ncr": "Delhi",
    "wb": "West Bengal",
    "west bengal": "West Bengal",
    "bengal": "West Bengal",
    "orissa": "Odisha",
    "odisha": "Odisha",
    "py": "Puducherry",
    "pondicherry": "Puducherry",
    "puducherry": "Puducherry",
    "up": "Uttar Pradesh",
    "uttar pradesh": "Uttar Pradesh",
    "uk": "Uttarakhand",
    "uttarakhand": "Uttarakhand",
    "uttaranchal": "Uttarakhand",
    "mp": "Madhya Pradesh",
    "madhya pradesh": "Madhya Pradesh",
    "gujarat": "Gujarat",
    "gj": "Gujarat",
    "rajasthan": "Rajasthan",
    "rj": "Rajasthan",
    "punjab": "Punjab",
    "pb": "Punjab",
    "haryana": "Haryana",
    "hr": "Haryana",
    "bihar": "Bihar",
    "br": "Bihar",
    "assam": "Assam",
    "as": "Assam",
    "goa": "Goa",
    "ga": "Goa",
    "jharkhand": "Jharkhand",
    "jh": "Jharkhand",
    "chhattisgarh": "Chhattisgarh",
    "cg": "Chhattisgarh",
    "himachal": "Himachal Pradesh",
    "himachal pradesh": "Himachal Pradesh",
    "hp": "Himachal Pradesh",
    "jammu": "Jammu and Kashmir",
    "kashmir": "Jammu and Kashmir",
    "j&k": "Jammu and Kashmir",
    "jammu and kashmir": "Jammu and Kashmir",
    "jk": "Jammu and Kashmir",
    "chandigarh": "Chandigarh",
    "ch": "Chandigarh",
    "tripura": "Tripura",
    "tr": "Tripura",
    "meghalaya": "Meghalaya",
    "ml": "Meghalaya",
    "manipur": "Manipur",
    "mn": "Manipur",
    "mizoram": "Mizoram",
    "mz": "Mizoram",
    "nagaland": "Nagaland",
    "nl": "Nagaland",
    "arunachal": "Arunachal Pradesh",
    "arunachal pradesh": "Arunachal Pradesh",
    "ar": "Arunachal Pradesh",
    "sikkim": "Sikkim",
    "sk": "Sikkim",
    "ladakh": "Ladakh",
    "la": "Ladakh",
    "lakshadweep": "Lakshadweep",
    "ld": "Lakshadweep",
    "andaman": "Andaman and Nicobar Islands",
    "andaman & nicobar": "Andaman and Nicobar Islands",
    "andaman and nicobar islands": "Andaman and Nicobar Islands",
    "an": "Andaman and Nicobar Islands",
    "daman": "Dadra and Nagar Haveli and Daman and Diu",
    "diu": "Dadra and Nagar Haveli and Daman and Diu",
    "dadra": "Dadra and Nagar Haveli and Daman and Diu",
    "dadra and nagar haveli and daman and diu": "Dadra and Nagar Haveli and Daman and Diu"
};

/**
 * Normalizes any freeform or selected state string to a canonical Indian state name.
 */
export const normalizeIndianState = (rawState) => {
    if (!rawState || typeof rawState !== 'string') return '';
    const clean = rawState.trim().toLowerCase().replace(/[^a-z0-9& ]/g, '').replace(/\s+/g, ' ');

    if (STATE_ALIAS_MAP[clean]) {
        return STATE_ALIAS_MAP[clean];
    }

    const exactMatch = INDIAN_STATES_AND_UTS.find(
        (s) => s.toLowerCase() === clean
    );
    if (exactMatch) return exactMatch;

    const partialMatch = INDIAN_STATES_AND_UTS.find(
        (s) => clean.includes(s.toLowerCase()) || s.toLowerCase().includes(clean)
    );
    if (partialMatch) return partialMatch;

    return rawState.trim();
};

export const INITIAL_SAREE_TIER_CONFIG = {
    isEnabled: true,
    flatThreshold: 4,
    inactiveFallback: 'courier_quote', // 'courier_quote' | 'default_rate'
    stateRules: {
        "Tamil Nadu": { isActive: true, perSareeRate: 30, flatTotal: 100 },
        "Kerala": { isActive: true, perSareeRate: 50, flatTotal: 120 },
        "Karnataka": { isActive: true, perSareeRate: 50, flatTotal: 120 },
        "Andhra Pradesh": { isActive: true, perSareeRate: 80, flatTotal: 150 }
    }
};

export const getSareeTierLabels = (flatThreshold = 4) => {
    const t = Math.max(2, parseInt(flatThreshold, 10) || 4);
    return {
        perSareeLabel: t === 2 ? '1 saree' : `1 to ${t - 1} per saree`,
        flatTotalLabel: `${t} or more flat`
    };
};

/**
 * Validates delivery settings for Super Admin configuration.
 */
export const validateDeliverySettings = (settings) => {
    if (!settings || typeof settings !== 'object') {
        return { isValid: false, error: 'Invalid delivery settings object.' };
    }

    if (settings.defaultRate !== undefined && settings.defaultRate !== null && settings.defaultRate !== '') {
        const def = Number(settings.defaultRate);
        if (!Number.isFinite(def) || def < 0) {
            return { isValid: false, error: 'Default delivery rate must be a non-negative amount (₹0 or higher).' };
        }
    }

    if (settings.jewelsFreeDeliveryThreshold !== undefined && settings.jewelsFreeDeliveryThreshold !== null && settings.jewelsFreeDeliveryThreshold !== '') {
        const jt = Number(settings.jewelsFreeDeliveryThreshold);
        if (!Number.isFinite(jt) || jt < 0) {
            return { isValid: false, error: 'Jewellery free delivery threshold must be a non-negative amount.' };
        }
    }
    if (settings.drapesFreeDeliveryThreshold !== undefined && settings.drapesFreeDeliveryThreshold !== null && settings.drapesFreeDeliveryThreshold !== '') {
        const dt = Number(settings.drapesFreeDeliveryThreshold);
        if (!Number.isFinite(dt) || dt < 0) {
            return { isValid: false, error: 'Saree free delivery threshold must be a non-negative amount.' };
        }
    }

    // Validate sareeTierConfig when present
    if (settings.sareeTierConfig) {
        const stc = settings.sareeTierConfig;
        const t = Number(stc.flatThreshold);
        if (!Number.isInteger(t) || t < 2) {
            return {
                isValid: false,
                error: 'Saree flat-rate threshold must be a whole number of at least 2.'
            };
        }
        if (stc.stateRules && typeof stc.stateRules === 'object') {
            const seenCanonical = new Set();
            for (const [rawKey, rule] of Object.entries(stc.stateRules)) {
                const canonical = normalizeIndianState(rawKey);
                if (!INDIAN_STATES_AND_UTS.includes(canonical)) {
                    return {
                        isValid: false,
                        error: `State "${rawKey}" is not a recognized Indian State or Union Territory.`
                    };
                }
                if (seenCanonical.has(canonical)) {
                    return {
                        isValid: false,
                        error: `Duplicate state rule detected for "${canonical}".`
                    };
                }
                seenCanonical.add(canonical);

                const perRate = Number(rule?.perSareeRate);
                const flat = Number(rule?.flatTotal);
                if (!Number.isFinite(perRate) || perRate < 0) {
                    return {
                        isValid: false,
                        error: `Per-saree rate for ${canonical} must be a non-negative number.`
                    };
                }
                if (!Number.isFinite(flat) || flat < 0) {
                    return {
                        isValid: false,
                        error: `Flat total for ${canonical} must be a non-negative number.`
                    };
                }
            }
        }
    }

    // Signature Sarees Quantity Delivery Settings Validation (legacy_block mode)
    const sq = settings.sareeQuantityDelivery;
    if (sq) {
        if (sq.blockSize !== undefined && sq.blockSize !== null && sq.blockSize !== '') {
            const bs = Number(sq.blockSize);
            if (!Number.isInteger(bs) || bs <= 0) {
                return {
                    isValid: false,
                    error: 'Sarees per delivery block must be a positive whole number (e.g. 5). Zero, negative, and fractional values are not permitted.'
                };
            }
        } else if (sq.isEnabled) {
            return {
                isValid: false,
                error: 'Sarees per delivery block must be configured before enabling quantity delivery.'
            };
        }

        if (sq.chargePerBlock !== undefined && sq.chargePerBlock !== null && sq.chargePerBlock !== '') {
            const cp = Number(sq.chargePerBlock);
            if (isNaN(cp) || cp < 0) {
                return {
                    isValid: false,
                    error: 'Additional delivery charge per saree block must be a non-negative amount (₹0 or greater).'
                };
            }
        } else if (sq.isEnabled) {
            return {
                isValid: false,
                error: 'Additional delivery charge per saree block must be configured before enabling quantity delivery.'
            };
        }
    }

    // Narayani Gallery Quantity Delivery Settings Validation
    const jq = settings.jewelsQuantityDelivery;
    if (jq) {
        if (jq.blockSize !== undefined && jq.blockSize !== null && jq.blockSize !== '') {
            const bs = Number(jq.blockSize);
            if (!Number.isInteger(bs) || bs <= 0) {
                return {
                    isValid: false,
                    error: 'Jewellery units per delivery block must be a positive whole number (e.g. 3). Zero, negative, and fractional values are not permitted.'
                };
            }
        } else if (jq.isEnabled) {
            return {
                isValid: false,
                error: 'Jewellery units per delivery block must be configured before enabling quantity delivery.'
            };
        }

        if (jq.chargePerBlock !== undefined && jq.chargePerBlock !== null && jq.chargePerBlock !== '') {
            const cp = Number(jq.chargePerBlock);
            if (isNaN(cp) || cp < 0) {
                return {
                    isValid: false,
                    error: 'Additional delivery charge per jewellery block must be a non-negative amount (₹0 or greater).'
                };
            }
        } else if (jq.isEnabled) {
            return {
                isValid: false,
                error: 'Additional delivery charge per jewellery block must be configured before enabling quantity delivery.'
            };
        }
    }

    // State rates validation
    if (settings.stateRates && typeof settings.stateRates === 'object') {
        for (const [st, val] of Object.entries(settings.stateRates)) {
            if (val !== undefined && val !== null && val !== '') {
                const num = Number(val);
                if (isNaN(num) || num < 0) {
                    return { isValid: false, error: `Delivery charge for ${st} must be a non-negative number.` };
                }
            }
        }
    }

    return { isValid: true };
};

const summarizeCart = (cartItems, subtotal) => {
    let sareeCount = 0;
    let jewelsCount = 0;
    let sareeSubtotal = 0;
    let jewelsSubtotal = 0;

    if (Array.isArray(cartItems) && cartItems.length > 0) {
        cartItems.forEach((item) => {
            const price = Number(item.price) || 0;
            const qty = Math.max(0, Math.floor(Number(item.quantity) || 0));
            const line = price * qty;
            // Use canonical product store; do not guess from title if store is provided
            const store = item.store || resolveProductStore(item);
            if (store === 'drapes') {
                sareeCount += qty;
                sareeSubtotal += line;
            } else {
                jewelsCount += qty;
                jewelsSubtotal += line;
            }
        });
    } else {
        jewelsSubtotal = Number(subtotal) || 0;
    }

    return { sareeCount, jewelsCount, sareeSubtotal, jewelsSubtotal };
};

/**
 * Shared delivery calculation engine used across Admin Preview, Checkout, Order Creation, and Invoices.
 * Supports:
 * - 'saree_tier' mode: 1..(t-1) per-saree rate, >= t flat total once, plus manual courier quote for Other states.
 * - 'legacy_block' mode: existing state base rate + optional block surcharges (backward-compatible default).
 */
export const calculateDeliveryCharge = (
    stateName,
    subtotal = 0,
    deliverySettings = {},
    cartItems = [],
    courierQuote = null
) => {
    const isEnabled = deliverySettings?.isEnabled !== false;
    if (!isEnabled) {
        return {
            charge: 0,
            baseCharge: 0,
            effectiveBaseCharge: 0,
            isBaseFree: true,
            isFree: true,
            policyMode: deliverySettings?.shippingPolicyMode || 'legacy_block',
            reason: 'Delivery charges disabled',
            tipMessage: '',
            quoteRequired: false,
            isQuotePending: false,
            arithmeticText: 'Delivery disabled: ₹0',
            jewelsSubtotal: 0,
            drapesSubtotal: 0,
            sareeCount: 0,
            sareeShippingCharge: 0,
            jewelsShippingCharge: 0,
            sareeBlockSize: 0,
            sareeAddlBlocks: 0,
            sareeSurcharge: 0,
            sareeSurchargeWaived: false,
            sareeSurchargeEnabled: false,
            jewelsCount: 0,
            jewelsBlockSize: 0,
            jewelsAddlBlocks: 0,
            jewelsSurcharge: 0,
            jewelsSurchargeWaived: false,
            jewelsSurchargeEnabled: false
        };
    }

    const { sareeCount, jewelsCount, sareeSubtotal, jewelsSubtotal } = summarizeCart(cartItems, subtotal);
    const totalUnits = sareeCount + jewelsCount;
    const hasSarees = sareeCount > 0 || sareeSubtotal > 0;
    const hasJewels = jewelsCount > 0 || jewelsSubtotal > 0;
    const computedSubtotal = (Array.isArray(cartItems) && cartItems.length > 0)
        ? (sareeSubtotal + jewelsSubtotal)
        : (Number(subtotal) || 0);

    if ((!cartItems || cartItems.length === 0 || totalUnits === 0) && Number(subtotal) === 0) {
        return {
            charge: 0,
            baseCharge: 0,
            effectiveBaseCharge: 0,
            isBaseFree: true,
            isFree: true,
            policyMode: deliverySettings?.shippingPolicyMode || 'legacy_block',
            reason: 'Empty cart',
            tipMessage: '',
            state: stateName || '',
            quoteRequired: false,
            isQuotePending: false,
            arithmeticText: 'Empty cart: ₹0',
            jewelsSubtotal: 0,
            drapesSubtotal: 0,
            sareeCount: 0,
            sareeShippingCharge: 0,
            jewelsShippingCharge: 0,
            sareeBlockSize: 0,
            sareeAddlBlocks: 0,
            sareeSurcharge: 0,
            sareeSurchargeWaived: false,
            sareeSurchargeEnabled: false,
            jewelsCount: 0,
            jewelsBlockSize: 0,
            jewelsAddlBlocks: 0,
            jewelsSurcharge: 0,
            jewelsSurchargeWaived: false,
            jewelsSurchargeEnabled: false
        };
    }

    const normalizedState = normalizeIndianState(stateName);
    const policyMode = deliverySettings?.shippingPolicyMode || 'legacy_block';

    const jewelsThreshold = deliverySettings?.jewelsFreeDeliveryThreshold !== undefined
        ? Number(deliverySettings.jewelsFreeDeliveryThreshold)
        : 5000;
    const drapesThreshold = deliverySettings?.drapesFreeDeliveryThreshold !== undefined
        ? Number(deliverySettings.drapesFreeDeliveryThreshold)
        : 10000;
    const globalThreshold = parseFloat(deliverySettings?.freeDeliveryThreshold) || 0;

    const sareeQualifies = hasSarees && drapesThreshold > 0 && sareeSubtotal >= drapesThreshold;
    const jewelsQualifies = hasJewels && jewelsThreshold > 0 && jewelsSubtotal >= jewelsThreshold;
    const globalQualifies = globalThreshold > 0 && computedSubtotal >= globalThreshold;

    // --- NEW CONFIGURABLE SAREE TIER POLICY ---
    if (policyMode === 'saree_tier' && hasSarees) {
        const stc = {
            ...INITIAL_SAREE_TIER_CONFIG,
            ...(deliverySettings?.sareeTierConfig || {})
        };
        const t = Math.max(2, parseInt(stc.flatThreshold, 10) || 4);
        const stateRules = stc.stateRules || {};
        const matchedRule = stateRules[normalizedState] || null;
        const policyEnabled = stc.isEnabled !== false;

        let rawSareeShipping = 0;
        let quoteRequired = false;
        let isQuotePending = false;
        let matchedSlab = '';
        let arithmeticText = '';
        let fallbackUsed = '';

        if (globalQualifies) {
            rawSareeShipping = 0;
            arithmeticText = `Global free delivery threshold (₹${globalThreshold.toLocaleString('en-IN')}) met: ₹0`;
        } else if (!policyEnabled || !matchedRule || matchedRule.isActive === false) {
            if (!policyEnabled) {
                fallbackUsed = 'Saree tier policy disabled';
            } else if (!matchedRule) {
                fallbackUsed = 'Other states (no configured saree rule)';
            } else {
                fallbackUsed = 'State rule inactive';
            }

            if (stc.inactiveFallback === 'default_rate' && policyEnabled) {
                const defRate = Math.max(0, Number(deliverySettings?.defaultRate) || 100);
                rawSareeShipping = defRate;
                matchedSlab = 'Default fallback rate';
                arithmeticText = `${fallbackUsed} → Default rate ₹${defRate}`;
            } else {
                quoteRequired = true;
                const confirmedAmount = courierQuote && courierQuote.status === 'confirmed' && Number.isFinite(Number(courierQuote.amount))
                    ? Math.max(0, Number(courierQuote.amount))
                    : null;
                if (confirmedAmount !== null) {
                    rawSareeShipping = confirmedAmount;
                    isQuotePending = false;
                    matchedSlab = 'Confirmed courier quote';
                    arithmeticText = `Confirmed courier quote: ₹${confirmedAmount}`;
                } else {
                    rawSareeShipping = null;
                    isQuotePending = true;
                    matchedSlab = 'Courier quote required';
                    arithmeticText = 'Courier charge pending confirmation';
                }
            }
        } else {
            // Active state rule found
            if (sareeCount < t) {
                rawSareeShipping = sareeCount * Number(matchedRule.perSareeRate || 0);
                matchedSlab = `1 to ${t - 1} per saree`;
                arithmeticText = `${sareeCount} × ₹${matchedRule.perSareeRate} = ₹${rawSareeShipping}`;
            } else {
                rawSareeShipping = Number(matchedRule.flatTotal || 0);
                matchedSlab = `${t} or more flat`;
                arithmeticText = `${t}+ sarees flat total = ₹${rawSareeShipping}`;
            }
        }

        // Apply saree free-delivery override (only when not pending quote, or if global/saree threshold waives it)
        let sareeShippingCharge = rawSareeShipping;
        let sareeSurchargeWaived = false;
        let freeReason = '';
        let tipMessage = '';

        if (globalQualifies) {
            sareeShippingCharge = 0;
            sareeSurchargeWaived = true;
            freeReason = `Free delivery on orders for ₹${globalThreshold.toLocaleString('en-IN')} and above!`;
        } else if (sareeQualifies && !isQuotePending) {
            sareeShippingCharge = 0;
            sareeSurchargeWaived = (rawSareeShipping || 0) > 0;
            freeReason = `Free delivery unlocked on Signature Sarees for ₹${drapesThreshold.toLocaleString('en-IN')} and above!`;
        } else if (drapesThreshold > 0 && !sareeQualifies && !isQuotePending) {
            const diff = drapesThreshold - sareeSubtotal;
            tipMessage = `Add ₹${diff.toFixed(2)} more in Signature Sarees to unlock Free Delivery!`;
        }

        // Jewellery component in a mixed cart (no duplicate legacy base fee stacked)
        let jewelsShippingCharge = 0;
        let jewelsSurchargeWaived = false;
        const jq = deliverySettings?.jewelsQuantityDelivery || {};
        const jewelsSurchargeEnabled = Boolean(jq.isEnabled);
        const jewelsBlockSize = Math.max(1, parseInt(jq.blockSize, 10) || 3);
        const jewelsChargePerBlock = Math.max(0, Number(jq.chargePerBlock) || 0);
        let jewelsAddlBlocks = 0;
        let rawJewelsSurcharge = 0;
        if (hasJewels && jewelsSurchargeEnabled && jewelsCount > jewelsBlockSize) {
            jewelsAddlBlocks = Math.ceil((jewelsCount - jewelsBlockSize) / jewelsBlockSize);
            rawJewelsSurcharge = jewelsAddlBlocks * jewelsChargePerBlock;
        }

        if (hasJewels) {
            if (globalQualifies || jewelsQualifies) {
                jewelsShippingCharge = 0;
                jewelsSurchargeWaived = rawJewelsSurcharge > 0;
            } else {
                jewelsShippingCharge = rawJewelsSurcharge;
            }
        }

        const totalCharge = isQuotePending
            ? null
            : (Number(sareeShippingCharge || 0) + Number(jewelsShippingCharge || 0));

        return {
            charge: totalCharge,
            baseCharge: 0,
            effectiveBaseCharge: 0,
            isBaseFree: true,
            isFree: totalCharge === 0,
            policyMode: 'saree_tier',
            state: normalizedState || 'Unspecified',
            isDefaultState: !matchedRule,
            matchedRule: matchedRule ? { state: normalizedState, ...matchedRule } : null,
            matchedSlab,
            flatThreshold: t,
            arithmeticText,
            fallbackUsed,
            quoteRequired,
            isQuotePending,
            courierQuote: courierQuote || null,
            reason: isQuotePending
                ? 'Courier charge pending confirmation'
                : (freeReason || (hasJewels && jewelsShippingCharge > 0
                    ? `Saree shipping (${arithmeticText}) + Jewellery surcharge (₹${jewelsShippingCharge})`
                    : arithmeticText)),
            tipMessage,
            sareeCount,
            sareeShippingCharge,
            rawSareeShipping,
            sareeBlockSize: 0,
            sareeAddlBlocks: 0,
            sareeSurcharge: 0,
            rawSareeSurcharge: 0,
            sareeSurchargeWaived,
            sareeSurchargeEnabled: false,
            sareeQualifies,
            jewelsCount,
            jewelsShippingCharge,
            jewelsBlockSize: jewelsSurchargeEnabled ? jewelsBlockSize : 0,
            jewelsAddlBlocks,
            jewelsSurcharge: jewelsShippingCharge,
            rawJewelsSurcharge,
            jewelsSurchargeWaived,
            jewelsSurchargeEnabled,
            jewelsChargePerBlock,
            jewelsQualifies,
            jewelsSubtotal,
            drapesSubtotal: sareeSubtotal,
            jewelsThreshold,
            drapesThreshold
        };
    }

    // --- LEGACY BLOCK MODE (or Jewellery-only order) ---
    const rates = deliverySettings?.stateRates || {};
    const defaultRate = typeof deliverySettings?.defaultRate === 'number'
        ? deliverySettings.defaultRate
        : (parseFloat(deliverySettings?.defaultRate) || 100);

    let rawBaseCharge = Math.max(0, defaultRate);
    let isDefaultState = true;

    if (rates[normalizedState] !== undefined && rates[normalizedState] !== null && rates[normalizedState] !== '') {
        rawBaseCharge = Math.max(0, parseFloat(rates[normalizedState]) || 0);
        isDefaultState = false;
    }

    const sq = deliverySettings?.sareeQuantityDelivery || {};
    const sareeSurchargeEnabled = Boolean(sq.isEnabled);
    const sareeBlockSize = Math.max(1, parseInt(sq.blockSize, 10) || 5);
    const sareeChargePerBlock = Math.max(0, Number(sq.chargePerBlock) || 0);

    let sareeAddlBlocks = 0;
    let rawSareeSurcharge = 0;
    if (sareeSurchargeEnabled && sareeCount > sareeBlockSize) {
        sareeAddlBlocks = Math.ceil((sareeCount - sareeBlockSize) / sareeBlockSize);
        rawSareeSurcharge = sareeAddlBlocks * sareeChargePerBlock;
    }

    const jq = deliverySettings?.jewelsQuantityDelivery || {};
    const jewelsSurchargeEnabled = Boolean(jq.isEnabled);
    const jewelsBlockSize = Math.max(1, parseInt(jq.blockSize, 10) || 3);
    const jewelsChargePerBlock = Math.max(0, Number(jq.chargePerBlock) || 0);

    let jewelsAddlBlocks = 0;
    let rawJewelsSurcharge = 0;
    if (jewelsSurchargeEnabled && jewelsCount > jewelsBlockSize) {
        jewelsAddlBlocks = Math.ceil((jewelsCount - jewelsBlockSize) / jewelsBlockSize);
        rawJewelsSurcharge = jewelsAddlBlocks * jewelsChargePerBlock;
    }

    let effectiveBaseCharge = rawBaseCharge;
    let sareeSurcharge = rawSareeSurcharge;
    let jewelsSurcharge = rawJewelsSurcharge;
    let sareeSurchargeWaived = false;
    let jewelsSurchargeWaived = false;
    let isBaseFree = false;
    let freeReason = '';
    let tipMessage = '';

    if (globalQualifies) {
        effectiveBaseCharge = 0;
        sareeSurcharge = 0;
        jewelsSurcharge = 0;
        sareeSurchargeWaived = rawSareeSurcharge > 0;
        jewelsSurchargeWaived = rawJewelsSurcharge > 0;
        isBaseFree = true;
        freeReason = `Free delivery on orders for ₹${globalThreshold.toLocaleString('en-IN')} and above!`;
    } else if (hasSarees && !hasJewels) {
        if (sareeQualifies) {
            effectiveBaseCharge = 0;
            sareeSurcharge = 0;
            sareeSurchargeWaived = rawSareeSurcharge > 0;
            isBaseFree = true;
            freeReason = `Free delivery unlocked on Signature Sarees for ₹${drapesThreshold.toLocaleString('en-IN')} and above!`;
        } else {
            effectiveBaseCharge = rawBaseCharge;
            sareeSurcharge = rawSareeSurcharge;
            if (drapesThreshold > 0) {
                const diff = drapesThreshold - sareeSubtotal;
                tipMessage = `Add ₹${diff.toFixed(2)} more in Signature Sarees to unlock Free Delivery!`;
            }
        }
    } else if (hasJewels && !hasSarees) {
        if (jewelsQualifies) {
            effectiveBaseCharge = 0;
            jewelsSurcharge = 0;
            jewelsSurchargeWaived = rawJewelsSurcharge > 0;
            isBaseFree = true;
            freeReason = `Free delivery unlocked on Narayani Gallery for ₹${jewelsThreshold.toLocaleString('en-IN')} and above!`;
        } else {
            effectiveBaseCharge = rawBaseCharge;
            jewelsSurcharge = rawJewelsSurcharge;
            if (jewelsThreshold > 0) {
                const diff = jewelsThreshold - jewelsSubtotal;
                tipMessage = `Add ₹${diff.toFixed(2)} more in Narayani Gallery to unlock Free Delivery!`;
            }
        }
    } else if (hasSarees && hasJewels) {
        if (sareeQualifies && jewelsQualifies) {
            effectiveBaseCharge = 0;
            sareeSurcharge = 0;
            jewelsSurcharge = 0;
            sareeSurchargeWaived = rawSareeSurcharge > 0;
            jewelsSurchargeWaived = rawJewelsSurcharge > 0;
            isBaseFree = true;
            freeReason = `Free delivery unlocked on entire order (Narayani Gallery ₹${jewelsThreshold.toLocaleString('en-IN')} and above & Signature Sarees ₹${drapesThreshold.toLocaleString('en-IN')} and above)!`;
        } else if (sareeQualifies && !jewelsQualifies) {
            effectiveBaseCharge = rawBaseCharge;
            sareeSurcharge = 0;
            sareeSurchargeWaived = rawSareeSurcharge > 0;
            jewelsSurcharge = rawJewelsSurcharge;
            isBaseFree = false;
            freeReason = `Signature Sarees delivery surcharge waived (₹${drapesThreshold.toLocaleString('en-IN')} and above). Base delivery applies.`;
            const jewelDiff = jewelsThreshold - jewelsSubtotal;
            tipMessage = `Add ₹${jewelDiff.toFixed(2)} more in Narayani Gallery to unlock Free Delivery on entire order!`;
        } else if (!sareeQualifies && jewelsQualifies) {
            effectiveBaseCharge = rawBaseCharge;
            jewelsSurcharge = 0;
            jewelsSurchargeWaived = rawJewelsSurcharge > 0;
            sareeSurcharge = rawSareeSurcharge;
            isBaseFree = false;
            freeReason = `Narayani Gallery delivery surcharge waived (₹${jewelsThreshold.toLocaleString('en-IN')} and above). Base delivery applies.`;
            const sareeDiff = drapesThreshold - sareeSubtotal;
            tipMessage = `Add ₹${sareeDiff.toFixed(2)} more in Signature Sarees to unlock Free Delivery on entire order!`;
        } else {
            effectiveBaseCharge = rawBaseCharge;
            sareeSurcharge = rawSareeSurcharge;
            jewelsSurcharge = rawJewelsSurcharge;
            isBaseFree = false;
            const sareeDiff = drapesThreshold - sareeSubtotal;
            const jewelDiff = jewelsThreshold - jewelsSubtotal;
            tipMessage = `Add ₹${sareeDiff.toFixed(2)} in Signature Sarees OR ₹${jewelDiff.toFixed(2)} in Narayani Gallery to unlock Free Delivery!`;
        }
    }

    const totalDeliveryCharge = effectiveBaseCharge + sareeSurcharge + jewelsSurcharge;

    return {
        charge: totalDeliveryCharge,
        baseCharge: rawBaseCharge,
        effectiveBaseCharge,
        isBaseFree,
        isFree: totalDeliveryCharge === 0,
        policyMode,
        state: normalizedState || 'Unspecified',
        isDefaultState,
        quoteRequired: false,
        isQuotePending: false,
        arithmeticText: `Base ₹${effectiveBaseCharge}${sareeSurcharge > 0 ? ` + Saree ₹${sareeSurcharge}` : ''}${jewelsSurcharge > 0 ? ` + Jewel ₹${jewelsSurcharge}` : ''} = ₹${totalDeliveryCharge}`,
        reason: freeReason,
        tipMessage,
        sareeCount,
        sareeShippingCharge: sareeSurcharge,
        sareeBlockSize: sareeSurchargeEnabled ? sareeBlockSize : 0,
        sareeAddlBlocks,
        sareeSurcharge,
        rawSareeSurcharge,
        sareeSurchargeWaived,
        sareeSurchargeEnabled,
        sareeChargePerBlock,
        sareeQualifies,
        jewelsCount,
        jewelsShippingCharge: effectiveBaseCharge + jewelsSurcharge,
        jewelsBlockSize: jewelsSurchargeEnabled ? jewelsBlockSize : 0,
        jewelsAddlBlocks,
        jewelsSurcharge,
        rawJewelsSurcharge,
        jewelsSurchargeWaived,
        jewelsSurchargeEnabled,
        jewelsChargePerBlock,
        jewelsQualifies,
        jewelsSubtotal,
        drapesSubtotal: sareeSubtotal,
        jewelsThreshold,
        drapesThreshold
    };
};

/**
 * Generates customer-facing shipping summary text from active delivery settings.
 */
export const formatCustomerShippingSummary = (deliverySettings = {}) => {
    if (deliverySettings?.isEnabled === false) {
        return 'Delivery charges are currently waived across all orders.';
    }
    const mode = deliverySettings?.shippingPolicyMode || 'legacy_block';
    const jewelsT = Number(deliverySettings?.jewelsFreeDeliveryThreshold ?? 5000);
    const drapesT = Number(deliverySettings?.drapesFreeDeliveryThreshold ?? 10000);
    const parts = [];
    if (mode === 'saree_tier') {
        const stc = { ...INITIAL_SAREE_TIER_CONFIG, ...(deliverySettings?.sareeTierConfig || {}) };
        const t = Math.max(2, parseInt(stc.flatThreshold, 10) || 4);
        const { perSareeLabel, flatTotalLabel } = getSareeTierLabels(t);
        parts.push(`Saree shipping: ${perSareeLabel} in configured states, ${flatTotalLabel} once for ${t}+ sarees; other states by confirmed courier quote.`);
    } else {
        parts.push('State-wise delivery charges apply at checkout.');
    }
    if (jewelsT > 0) parts.push(`Free delivery on Narayani Gallery ₹${jewelsT.toLocaleString('en-IN')}+`);
    if (drapesT > 0) parts.push(`Free delivery on Signature Sarees ₹${drapesT.toLocaleString('en-IN')}+`);
    return parts.join(' ');
};

export const INITIAL_DELIVERY_SETTINGS = {
    isEnabled: true,
    shippingPolicyMode: 'legacy_block', // Explicit toggle: 'legacy_block' | 'saree_tier'
    defaultRate: 100,
    freeDeliveryThreshold: 0,
    jewelsFreeDeliveryThreshold: 5000,
    drapesFreeDeliveryThreshold: 10000,
    sareeTierConfig: INITIAL_SAREE_TIER_CONFIG,
    sareeQuantityDelivery: {
        isEnabled: false,
        blockSize: 5,
        chargePerBlock: 50
    },
    jewelsQuantityDelivery: {
        isEnabled: false,
        blockSize: 3,
        chargePerBlock: 30
    },
    stateRates: {
        "Tamil Nadu": 60,
        "Puducherry": 60,
        "Kerala": 80,
        "Karnataka": 80,
        "Andhra Pradesh": 80,
        "Telangana": 80,
        "Maharashtra": 100,
        "Goa": 100,
        "Delhi": 120,
        "Gujarat": 120,
        "Rajasthan": 120,
        "Uttar Pradesh": 120,
        "West Bengal": 120,
        "Madhya Pradesh": 120,
        "Bihar": 130,
        "Odisha": 130,
        "Punjab": 130,
        "Haryana": 130,
        "Himachal Pradesh": 140,
        "Uttarakhand": 140,
        "Assam": 150,
        "Jharkhand": 130,
        "Chhattisgarh": 130,
        "Jammu and Kashmir": 150,
        "Ladakh": 160,
        "Sikkim": 150,
        "Manipur": 160,
        "Meghalaya": 160,
        "Mizoram": 160,
        "Nagaland": 160,
        "Tripura": 160,
        "Arunachal Pradesh": 160,
        "Chandigarh": 120,
        "Dadra and Nagar Haveli and Daman and Diu": 120,
        "Lakshadweep": 170,
        "Andaman and Nicobar Islands": 180
    }
};
