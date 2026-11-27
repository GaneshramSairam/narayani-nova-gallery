// Isolated local in-memory + localStorage backend mimicking Firebase RTDB & Storage.
// Used during local development and automated tests so production Firebase is never touched.

import { INITIAL_DELIVERY_SETTINGS } from '../utils/deliveryUtils.js';
import { DEFAULT_STORE_WATERMARKS } from '../utils/watermarkConstants.js';

const STORAGE_KEY = 'narayani_local_isolated_db_v1';
const SIM_KEY = 'narayani_local_sim_flags_v1';

const createSvgDataUrl = (label, bg = '#4C0B0D', fg = '#D4AF37') => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320"><rect width="320" height="320" fill="${bg}"/><rect x="12" y="12" width="296" height="296" fill="none" stroke="${fg}" stroke-width="3"/><text x="160" y="165" font-family="Georgia, serif" font-size="22" fill="${fg}" text-anchor="middle">${label}</text></svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const nowMinusDays = (days) => new Date(Date.now() - days * 86400000).toISOString();

export const createInitialSyntheticDb = () => {
    const products = {
        'syn-j-1': {
            id: 'syn-j-1',
            title: 'Kemp Temple Necklace Set',
            artist: 'NG-NK-101',
            basePrice: 3200,
            discountPercent: 10,
            price: 2880,
            category: 'Necklace Sets',
            store: 'jewels',
            isNewArrival: true,
            description: 'Synthetic test jewellery piece with Kemp stones.',
            imageUrl: createSvgDataUrl('Kemp Necklace'),
            images: [createSvgDataUrl('Kemp Necklace')],
            stock: 3,
            createdAt: nowMinusDays(10),
            updatedAt: nowMinusDays(2),
            version: 1
        },
        'syn-j-2': {
            id: 'syn-j-2',
            title: 'Antique Jhumka Earrings',
            artist: 'NG-ER-102',
            basePrice: 1200,
            discountPercent: 0,
            price: 1200,
            category: 'Earrings',
            store: 'jewels',
            isNewArrival: false,
            description: 'Synthetic test antique gold-finish jhumkas.',
            imageUrl: createSvgDataUrl('Antique Jhumka'),
            images: [createSvgDataUrl('Antique Jhumka')],
            stock: 5,
            createdAt: nowMinusDays(15),
            updatedAt: nowMinusDays(12),
            version: 1
        },
        'syn-s-1': {
            id: 'syn-s-1',
            title: 'Kanchipuram Pure Silk Saree',
            artist: 'SS-SK-201',
            basePrice: 1000,
            discountPercent: 10,
            price: 900,
            category: 'Silk Sarees',
            store: 'drapes',
            isNewArrival: true,
            description: 'Synthetic test silk saree with zari border.',
            imageUrl: createSvgDataUrl('Silk Saree', '#2B0918', '#F5D061'),
            images: [createSvgDataUrl('Silk Saree', '#2B0918', '#F5D061')],
            stock: 10,
            createdAt: nowMinusDays(5),
            updatedAt: nowMinusDays(1),
            version: 1
        },
        'syn-s-2': {
            id: 'syn-s-2',
            title: 'Chettinad Cotton Saree',
            artist: 'SS-CT-202',
            basePrice: 1800,
            discountPercent: 5,
            price: 1710,
            category: 'Cotton Sarees',
            store: 'drapes',
            isNewArrival: false,
            description: 'Synthetic test handloom cotton saree.',
            imageUrl: createSvgDataUrl('Cotton Saree', '#1F2421', '#E5C978'),
            images: [createSvgDataUrl('Cotton Saree', '#1F2421', '#E5C978')],
            stock: 8,
            createdAt: nowMinusDays(20),
            updatedAt: nowMinusDays(18),
            version: 1
        }
    };

    const categories = {
        cat1: { id: 'cat1', name: 'Necklace Sets', store: 'jewels' },
        cat2: { id: 'cat2', name: 'Earrings', store: 'jewels' },
        cat3: { id: 'cat3', name: 'Bracelets', store: 'jewels' },
        cat4: { id: 'cat4', name: 'Bangles', store: 'jewels' },
        cat5: { id: 'cat5', name: 'Silk Sarees', store: 'drapes' },
        cat6: { id: 'cat6', name: 'Cotton Sarees', store: 'drapes' },
        cat7: { id: 'cat7', name: 'Linen Sarees', store: 'drapes' },
        cat8: { id: 'cat8', name: 'Chanderi Sarees', store: 'drapes' }
    };

    const orders = {
        'ORD-HIST-1001': {
            id: 'ORD-HIST-1001',
            date: nowMinusDays(30),
            status: 'Verified',
            customer: {
                name: 'Synthetic Test Customer',
                email: 'synthetic@example.invalid',
                phone: '9000000001',
                address: '10 Test Street, Chennai, Tamil Nadu - 600001',
                state: 'Tamil Nadu'
            },
            items: [
                {
                    id: 'syn-s-1',
                    title: 'Kanchipuram Pure Silk Saree',
                    artist: 'SS-SK-201',
                    basePrice: 1000,
                    discountPercent: 10,
                    price: 900,
                    quantity: 2,
                    store: 'drapes'
                }
            ],
            subtotal: 1800,
            deliveryCharge: 60,
            shippingState: 'Tamil Nadu',
            total: 1860,
            settingsVersion: 'legacy_block-v1',
            deliveryBreakdown: {
                state: 'Tamil Nadu',
                policyMode: 'legacy_block',
                baseCharge: 60,
                effectiveBaseCharge: 60,
                totalDeliveryCharge: 60,
                isFree: false,
                reason: 'Historical order snapshot'
            }
        }
    };

    return {
        adminUser: { email: 'admin@nila.local', password: 'Nila@123' },
        products,
        categories,
        orders,
        deliverySettings: {
            ...INITIAL_DELIVERY_SETTINGS,
            shippingPolicyMode: 'saree_tier'
        },
        storeWatermarks: DEFAULT_STORE_WATERMARKS,
        promotions: {
            'promo-1': {
                id: 'promo-1',
                text: 'LOCAL DEV MODE — Synthetic test catalog active',
                badge: 'DEV SANDBOX',
                link: '',
                isActive: true,
                createdAt: nowMinusDays(1)
            }
        },
        promoSettings: { isEnabled: true, speed: 4000 },
        socialLinks: { whatsapp: '', instagram: '' },
        invoiceSettings: {
            address: 'Synthetic Studio, Chennai - 600026',
            email: 'support@example.invalid',
            website: 'localhost'
        },
        contactSettings: {
            subtitle: 'Book a styling session or ask us about a specific piece.',
            email: 'hello@example.invalid',
            phone: '+91-90000-00000',
            address: 'Synthetic Studio, Vadapalani, Chennai - 600026',
            mapSrc: ''
        },
        activityLogs: {},
        messages: {},
        upiQrCode: null
    };
};

let memoryDb = null;
const listeners = new Map(); // path -> Set<callback>

const hasStorage = () => {
    try {
        return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
    } catch {
        return false;
    }
};

const loadDb = () => {
    if (memoryDb) return memoryDb;
    if (hasStorage()) {
        try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            if (raw) {
                memoryDb = JSON.parse(raw);
                return memoryDb;
            }
        } catch {
            // Fall through to seed
        }
    }
    memoryDb = createInitialSyntheticDb();
    saveDb();
    return memoryDb;
};

const saveDb = () => {
    if (hasStorage() && memoryDb) {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryDb));
        } catch {
            // Ignore quota errors in 500+ synthetic product stress tests
        }
    }
};

export const getSimulationFlags = () => {
    if (hasStorage()) {
        try {
            const raw = window.localStorage.getItem(SIM_KEY);
            if (raw) return JSON.parse(raw);
        } catch {
            // ignore
        }
    }
    return {
        denyWrites: false,
        offline: false,
        partialUploadFail: false,
        concurrentEditConflict: false
    };
};

export const setSimulationFlags = (flags) => {
    const next = { ...getSimulationFlags(), ...flags };
    if (hasStorage()) {
        try {
            window.localStorage.setItem(SIM_KEY, JSON.stringify(next));
        } catch {
            // ignore
        }
    }
    return next;
};

const checkSimulatedWriteError = () => {
    const flags = getSimulationFlags();
    if (flags.offline) {
        const err = new Error('Simulated offline failure: network unavailable. Your draft is preserved.');
        err.code = 'NETWORK_ERROR';
        throw err;
    }
    if (flags.denyWrites) {
        const err = new Error('Simulated permission-denied: Firebase rules rejected write.');
        err.code = 'PERMISSION_DENIED';
        throw err;
    }
};

const getByPath = (obj, path) => {
    if (!path) return obj;
    const parts = path.split('/').filter(Boolean);
    let cur = obj;
    for (const part of parts) {
        if (cur === null || cur === undefined || typeof cur !== 'object') return null;
        cur = cur[part];
    }
    return cur === undefined ? null : cur;
};

const setByPath = (obj, path, value) => {
    const parts = path.split('/').filter(Boolean);
    if (parts.length === 0) return value;
    let cur = obj;
    for (let i = 0; i < parts.length - 1; i++) {
        const p = parts[i];
        if (!cur[p] || typeof cur[p] !== 'object') cur[p] = {};
        cur = cur[p];
    }
    const last = parts[parts.length - 1];
    if (value === null || value === undefined) {
        delete cur[last];
    } else {
        cur[last] = value;
    }
    return obj;
};

const notifyPath = (changedPath) => {
    const db = loadDb();
    for (const [subPath, cbs] of listeners.entries()) {
        if (
            !changedPath ||
            subPath === changedPath ||
            changedPath.startsWith(subPath + '/') ||
            subPath.startsWith(changedPath + '/') ||
            subPath === ''
        ) {
            const val = getByPath(db, subPath);
            const snap = { val: () => (val === undefined ? null : structuredClone(val)) };
            cbs.forEach((cb) => {
                try {
                    cb(snap);
                } catch (e) {
                    console.error('Local subscriber error:', e);
                }
            });
        }
    }
};

export const localRef = (path = '') => ({
    _isLocalRef: true,
    path: String(path).replace(/^\/+|\/+$/g, '')
});

export const localPush = (refObj) => {
    const key = 'loc-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
    return {
        ...localRef(refObj.path ? `${refObj.path}/${key}` : key),
        key
    };
};

export const localOnValue = (refObj, callback) => {
    const db = loadDb();
    const p = refObj.path;
    if (!listeners.has(p)) listeners.set(p, new Set());
    listeners.get(p).add(callback);

    const val = getByPath(db, p);
    const snap = { val: () => (val === undefined ? null : structuredClone(val)) };
    // Deliver asynchronously like RTDB
    const timer = setTimeout(() => {
        if (listeners.get(p)?.has(callback)) {
            callback(snap);
        }
    }, 0);

    return () => {
        clearTimeout(timer);
        listeners.get(p)?.delete(callback);
    };
};

export const localGet = async (refObj) => {
    const db = loadDb();
    const val = getByPath(db, refObj.path);
    return { val: () => (val === undefined ? null : structuredClone(val)) };
};

export const localSet = async (refObj, value) => {
    checkSimulatedWriteError();
    const db = loadDb();
    setByPath(db, refObj.path, structuredClone(value));
    saveDb();
    notifyPath(refObj.path);
};

export const localUpdate = async (refObj, updates) => {
    checkSimulatedWriteError();
    const db = loadDb();
    const basePath = refObj.path;
    for (const [k, v] of Object.entries(updates || {})) {
        const fullPath = basePath ? `${basePath}/${k}` : k;
        setByPath(db, fullPath, structuredClone(v));
    }
    saveDb();
    notifyPath(basePath);
};

export const localRemove = async (refObj) => {
    checkSimulatedWriteError();
    const db = loadDb();
    setByPath(db, refObj.path, null);
    saveDb();
    notifyPath(refObj.path);
};

export const localUploadImage = async (file, index = 0) => {
    const flags = getSimulationFlags();
    if (flags.offline) {
        throw new Error('Upload failed: network offline.');
    }
    if (flags.denyWrites) {
        throw new Error('Upload failed: permission denied.');
    }
    if (flags.partialUploadFail && index % 2 === 1) {
        throw new Error(`Simulated partial upload failure on file "${file?.name || index}".`);
    }
    if (typeof FileReader !== 'undefined' && file instanceof Blob) {
        return await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error('Failed to read local image file.'));
            reader.readAsDataURL(file);
        });
    }
    return createSvgDataUrl(file?.name || 'Uploaded Image');
};

export const resetLocalSyntheticDb = () => {
    memoryDb = createInitialSyntheticDb();
    saveDb();
    notifyPath('');
};

export const seedSyntheticProducts = (count = 500) => {
    const db = loadDb();
    const jewelCats = ['Necklace Sets', 'Earrings', 'Bracelets', 'Bangles'];
    const drapeCats = ['Silk Sarees', 'Cotton Sarees', 'Linen Sarees', 'Chanderi Sarees'];
    const imgJ = createSvgDataUrl('Jewel Item');
    const imgS = createSvgDataUrl('Saree Item', '#2B0918', '#F5D061');
    const now = Date.now();
    for (let i = 1; i <= count; i++) {
        const isDrape = i % 2 === 0;
        const store = isDrape ? 'drapes' : 'jewels';
        const cat = isDrape ? drapeCats[i % drapeCats.length] : jewelCats[i % jewelCats.length];
        const basePrice = 800 + (i % 20) * 250;
        const discountPercent = (i % 4) * 5;
        const price = Math.round(basePrice * (1 - discountPercent / 100));
        const ts = new Date(now - i * 60000).toISOString();
        const id = `syn-bulk-${i}`;
        db.products[id] = {
            id,
            title: isDrape ? `Synthetic Handloom Saree #${i}` : `Synthetic Heritage Jewel #${i}`,
            artist: isDrape ? `SS-${String(i).padStart(4, '0')}` : `NG-${String(i).padStart(4, '0')}`,
            basePrice,
            discountPercent,
            price,
            category: cat,
            store,
            isNewArrival: i <= 12,
            description: `Synthetic catalog item #${i} for local verification.`,
            imageUrl: isDrape ? imgS : imgJ,
            images: [isDrape ? imgS : imgJ],
            stock: 5,
            createdAt: ts,
            updatedAt: ts,
            version: 1
        };
    }
    saveDb();
    notifyPath('products');
    return Object.keys(db.products).length;
};
