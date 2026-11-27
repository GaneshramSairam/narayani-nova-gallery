// Shared pricing utility used across Product Editor, Inline Price Editor,
// Product Display, Cart, Checkout, and Invoice generation.

export const roundCurrency = (value) => {
    const num = Number(value);
    if (!Number.isFinite(num)) return 0;
    return Math.round((num + Number.EPSILON) * 100) / 100;
};

export const calculateSellingPrice = (basePrice, discountPercent = 0) => {
    const mrp = Number(basePrice);
    const disc = Number(discountPercent) || 0;
    if (!Number.isFinite(mrp) || mrp < 0) return 0;
    if (!Number.isFinite(disc) || disc < 0) return roundCurrency(mrp);
    const clampedDisc = Math.min(100, Math.max(0, disc));
    return roundCurrency(mrp * (1 - clampedDisc / 100));
};

/**
 * Derives discount percentage from MRP and an entered selling price with 4-decimal precision
 * so that reloading and recomputing MRP * (1 - discount / 100) preserves the intended selling price.
 */
export const deriveDiscountFromSellingPrice = (basePrice, sellingPrice) => {
    const mrp = Number(basePrice);
    const sp = Number(sellingPrice);
    if (!Number.isFinite(mrp) || mrp <= 0 || !Number.isFinite(sp)) return 0;
    const raw = (1 - sp / mrp) * 100;
    return Math.round((Math.min(100, Math.max(0, raw)) + Number.EPSILON) * 10000) / 10000;
};

export const formatDiscountDisplay = (discountPercent) => {
    const num = Number(discountPercent);
    if (!Number.isFinite(num) || num <= 0) return '0';
    const rounded = Math.round(num * 100) / 100;
    return Number.isInteger(rounded) ? String(rounded) : String(rounded);
};

export const formatPriceDisplay = (value) => {
    const num = roundCurrency(value);
    return Number.isInteger(num) ? String(num) : num.toFixed(2);
};

/**
 * Validates product pricing fields.
 * Zero-price products are disallowed by default (allowZeroPrice = false).
 */
export const validateProductPricing = ({
    basePrice,
    discountPercent = 0,
    sellingPrice,
    mode = 'discount', // 'discount' | 'sellingPrice'
    allowZeroPrice = false
}) => {
    const mrp = Number(basePrice);
    if (basePrice === '' || basePrice === null || basePrice === undefined || !Number.isFinite(mrp)) {
        return { isValid: false, error: 'Base price (MRP) must be a valid finite number.' };
    }
    if (allowZeroPrice ? mrp < 0 : mrp <= 0) {
        return {
            isValid: false,
            error: allowZeroPrice
                ? 'Base price (MRP) cannot be negative.'
                : 'Base price (MRP) must be greater than ₹0.'
        };
    }

    if (mode === 'sellingPrice') {
        const sp = Number(sellingPrice);
        if (sellingPrice === '' || sellingPrice === null || sellingPrice === undefined || !Number.isFinite(sp)) {
            return { isValid: false, error: 'Selling price must be a valid finite number.' };
        }
        if (allowZeroPrice ? sp < 0 : sp <= 0) {
            return {
                isValid: false,
                error: allowZeroPrice
                    ? 'Selling price cannot be negative.'
                    : 'Selling price must be greater than ₹0.'
            };
        }
        if (sp > mrp) {
            return {
                isValid: false,
                error: 'Selling price cannot exceed Base price (MRP).'
            };
        }
        const derivedDiscount = deriveDiscountFromSellingPrice(mrp, sp);
        return {
            isValid: true,
            basePrice: roundCurrency(mrp),
            discountPercent: derivedDiscount,
            price: roundCurrency(sp)
        };
    }

    const disc = discountPercent === '' || discountPercent === null || discountPercent === undefined
        ? 0
        : Number(discountPercent);
    if (!Number.isFinite(disc)) {
        return { isValid: false, error: 'Discount percentage must be a valid finite number.' };
    }
    if (disc < 0 || disc > 100) {
        return { isValid: false, error: 'Discount percentage must be between 0 and 100.' };
    }
    const computedPrice = calculateSellingPrice(mrp, disc);
    if (!allowZeroPrice && computedPrice <= 0) {
        return {
            isValid: false,
            error: 'Final selling price must be greater than ₹0 (100% discount is not permitted).'
        };
    }

    return {
        isValid: true,
        basePrice: roundCurrency(mrp),
        discountPercent: Math.round((disc + Number.EPSILON) * 10000) / 10000,
        price: computedPrice
    };
};

export const getProductEffectivePricing = (product) => {
    if (!product) {
        return { basePrice: 0, discountPercent: 0, price: 0, hasDiscount: false };
    }
    const basePrice = Number(product.basePrice ?? product.price) || 0;
    const discountPercent = Number(product.discountPercent) || 0;
    const price = product.price !== undefined && product.price !== null
        ? roundCurrency(product.price)
        : calculateSellingPrice(basePrice, discountPercent);
    return {
        basePrice: roundCurrency(basePrice),
        discountPercent,
        price,
        hasDiscount: discountPercent > 0 && basePrice > price
    };
};
