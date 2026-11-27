// Pure product domain utilities: persisted ordering, sorting, filtering, and search.
import { resolveProductStore } from './storeConstants.js';

export const PRODUCT_SORT_OPTIONS = [
    { value: 'recently_updated', label: 'Recently Updated' },
    { value: 'newest_created', label: 'Newest Created' },
    { value: 'name_asc', label: 'Name A to Z' },
    { value: 'price_asc', label: 'Price Low to High' },
    { value: 'price_desc', label: 'Price High to Low' }
];

const parseIsoOrNumericMs = (val) => {
    if (!val) return 0;
    if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
    const ms = Date.parse(val);
    return Number.isFinite(ms) ? ms : 0;
};

/**
 * Stable documented fallback for legacy products without updatedAt/createdAt:
 * 1. updatedAt timestamp
 * 2. createdAt timestamp
 * 3. Numeric epoch id (> 1e12)
 * 4. 0 (legacy fallback — preserves relative order without inventing dates)
 */
export const getProductUpdatedTimestamp = (product) => {
    if (!product) return 0;
    const upd = parseIsoOrNumericMs(product.updatedAt);
    if (upd > 0) return upd;
    const cr = parseIsoOrNumericMs(product.createdAt);
    if (cr > 0) return cr;
    const numId = Number(product.id);
    if (Number.isFinite(numId) && numId > 1000000000000) return numId;
    return 0;
};

export const getProductCreatedTimestamp = (product) => {
    if (!product) return 0;
    const cr = parseIsoOrNumericMs(product.createdAt);
    if (cr > 0) return cr;
    const numId = Number(product.id);
    if (Number.isFinite(numId) && numId > 1000000000000) return numId;
    return 0;
};

export const sortProducts = (products = [], sortBy = 'recently_updated') => {
    const list = [...products];
    list.sort((a, b) => {
        if (sortBy === 'newest_created') {
            const diff = getProductCreatedTimestamp(b) - getProductCreatedTimestamp(a);
            if (diff !== 0) return diff;
        } else if (sortBy === 'name_asc') {
            const cmp = String(a.title || '').localeCompare(String(b.title || ''), undefined, { sensitivity: 'base' });
            if (cmp !== 0) return cmp;
        } else if (sortBy === 'price_asc') {
            const diff = (Number(a.price) || 0) - (Number(b.price) || 0);
            if (diff !== 0) return diff;
        } else if (sortBy === 'price_desc') {
            const diff = (Number(b.price) || 0) - (Number(a.price) || 0);
            if (diff !== 0) return diff;
        } else {
            // Default: recently_updated
            const diff = getProductUpdatedTimestamp(b) - getProductUpdatedTimestamp(a);
            if (diff !== 0) return diff;
        }
        return String(a.id || '').localeCompare(String(b.id || ''));
    });
    return list;
};

export const filterProducts = (
    products = [],
    { search = '', storeFilter = 'all', categoryFilter = 'All' } = {}
) => {
    const q = String(search || '').trim().toLowerCase();
    return products.filter((p) => {
        const store = p.store || resolveProductStore(p);
        if (storeFilter !== 'all' && store !== storeFilter) {
            return false;
        }
        if (categoryFilter && categoryFilter !== 'All') {
            if (categoryFilter === 'New Arrivals') {
                if (!p.isNewArrival) return false;
            } else if ((p.category || '').trim() !== categoryFilter) {
                return false;
            }
        }
        if (q) {
            const title = String(p.title || '').toLowerCase();
            const code = String(p.artist || '').toLowerCase();
            if (!title.includes(q) && !code.includes(q)) {
                return false;
            }
        }
        return true;
    });
};
