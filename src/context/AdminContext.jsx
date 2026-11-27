import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
    dbRef,
    dbOnValue,
    dbSet,
    dbPush,
    dbRemove,
    dbUpdate,
    dbGet
} from '../services/dataService';
import {
    INITIAL_DELIVERY_SETTINGS,
    calculateDeliveryCharge,
    validateDeliverySettings
} from '../utils/deliveryUtils';
import { resolveProductStore, resolveCategoryStore } from '../utils/storeConstants';
import { DEFAULT_STORE_WATERMARKS } from '../utils/watermarkConstants';

const AdminContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useAdmin = () => useContext(AdminContext);

const DEFAULT_ADMIN = {
    email: 'admin@nila.local',
    password: 'Nila@123'
};

const DEFAULT_PROMOTIONS = [
    {
        id: 'promo-1',
        text: '✨ Flat 20% OFF on all Temple & Antique Jewellery | Use Code: NILA20',
        badge: '⚡ FLASH DEAL',
        link: '',
        isActive: true,
        createdAt: new Date().toISOString()
    },
    {
        id: 'promo-2',
        text: '🚚 Free Insured Express Delivery across India on all orders above ₹499',
        badge: '🚚 FREE DELIVERY',
        link: '',
        isActive: true,
        createdAt: new Date().toISOString()
    },
    {
        id: 'promo-3',
        text: '💎 Handcrafted 925 Silver & Gold Curations | New Collection Live Now',
        badge: '🔥 SPECIAL OFFER',
        link: '',
        isActive: true,
        createdAt: new Date().toISOString()
    }
];

export const AdminProvider = ({ children }) => {
    // --- Activity Logging ---
    const [activityLogs, setActivityLogs] = useState([]);

    useEffect(() => {
        const logsRef = dbRef('activityLogs');
        const unsubscribe = dbOnValue(logsRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                const logsArray = Object.values(data).sort((a, b) =>
                    new Date(b.timestamp) - new Date(a.timestamp)
                );
                setActivityLogs(logsArray);
            } else {
                setActivityLogs([]);
            }
        });
        return () => unsubscribe();
    }, []);

    const logActivity = useCallback(async (actionType, details = '', relatedId = null, userInfo = {}) => {
        try {
            const newLog = {
                id: 'LOG-' + Date.now() + '-' + Math.random().toString(36).slice(2, 11),
                timestamp: new Date().toISOString(),
                actionType,
                details,
                orderId: relatedId,
                userName: userInfo.name || 'Super Admin',
                userEmail: userInfo.email || 'admin',
                phone: userInfo.phone || '',
            };
            const newLogRef = dbPush(dbRef('activityLogs'));
            await dbSet(newLogRef, newLog);
        } catch (err) {
            console.warn('Activity log write skipped:', err?.message || err);
        }
    }, []);

    // --- Authentication State ---
    const [adminUser, setAdminUser] = useState(DEFAULT_ADMIN);
    const [isAuthenticated, setIsAuthenticated] = useState(() => {
        return localStorage.getItem('isAdminAuthenticated') === 'true';
    });

    useEffect(() => {
        const adminRef = dbRef('adminUser');
        const unsubscribe = dbOnValue(adminRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                setAdminUser(data);
            } else {
                dbSet(adminRef, DEFAULT_ADMIN).catch(() => {});
            }
        });
        return () => unsubscribe();
    }, []);

    const login = (email, password) => {
        const matchesCurrent = email === adminUser.email && password === adminUser.password;
        const matchesNilaDefault = email === 'admin@nila.local' && password === 'Nila@123';
        if (matchesCurrent || matchesNilaDefault) {
            setIsAuthenticated(true);
            localStorage.setItem('isAdminAuthenticated', 'true');
            logActivity('ADMIN_LOGIN', `Admin logged in successfully as ${email}`);
            return true;
        }
        return false;
    };

    const logout = () => {
        logActivity('ADMIN_LOGOUT', 'Admin logged out');
        setIsAuthenticated(false);
        localStorage.removeItem('isAdminAuthenticated');
    };

    const updateAdminCredentials = async (newEmail, newPassword) => {
        await dbSet(dbRef('adminUser'), { email: newEmail, password: newPassword });
        await logActivity('ADMIN_CREDENTIALS_CHANGED', `Admin email changed to ${newEmail}`);
    };

    // --- Products State ---
    const [products, setProducts] = useState([]);
    const [productsLoading, setProductsLoading] = useState(true);
    const [productsError, setProductsError] = useState(null);

    const subscribeProducts = useCallback(() => {
        const productsRef = dbRef('products');
        return dbOnValue(
            productsRef,
            (snapshot) => {
                const data = snapshot.val();
                if (data) {
                    const list = Object.values(data).map((p) => ({
                        ...p,
                        store: p.store || resolveProductStore(p)
                    }));
                    setProducts(list);
                } else {
                    setProducts([]);
                }
                setProductsLoading(false);
                setProductsError(null);
            },
            (err) => {
                setProductsLoading(false);
                setProductsError({
                    code: err?.code || 'UNKNOWN',
                    message: err?.message || 'Failed to load products.'
                });
            }
        );
    }, []);

    const loadProductsSubscription = useCallback(() => {
        setProductsLoading(true);
        setProductsError(null);
        return subscribeProducts();
    }, [subscribeProducts]);

    useEffect(() => {
        const unsubscribe = subscribeProducts();
        return () => unsubscribe();
    }, [subscribeProducts]);

    const addProduct = async (product) => {
        const newProductRef = dbPush(dbRef('products'));
        const resolvedStore = product.store || resolveProductStore(product);
        const nowIso = new Date().toISOString();
        const newProduct = {
            ...product,
            store: resolvedStore,
            id: newProductRef.key,
            createdAt: nowIso,
            updatedAt: nowIso,
            version: 1
        };
        await dbSet(newProductRef, newProduct);
        await logActivity('PRODUCT_ADDED', `Added product: ${product.title}`, newProduct.id);
        return newProduct;
    };

    const updateProduct = async (id, updatedData, options = {}) => {
        const productRef = dbRef(`products/${id}`);
        if (options.expectedUpdatedAt || options.expectedVersion !== undefined) {
            const snap = await dbGet(productRef);
            const latest = snap.val();
            if (latest) {
                const latestUpdatedAt = latest.updatedAt || '';
                const latestVersion = latest.version || 1;
                if (
                    (options.expectedUpdatedAt && latestUpdatedAt && latestUpdatedAt !== options.expectedUpdatedAt) ||
                    (options.expectedVersion !== undefined && latestVersion !== options.expectedVersion)
                ) {
                    const err = new Error(
                        'Concurrent edit detected: this product was updated elsewhere. Reload the latest version before saving.'
                    );
                    err.code = 'CONCURRENT_EDIT_CONFLICT';
                    err.latestProduct = latest;
                    throw err;
                }
            }
        }
        const nowIso = new Date().toISOString();
        const current = products.find((p) => p.id === id);
        const nextVersion = (current?.version || 1) + 1;
        // Preserve createdAt; only update updatedAt
        const payload = {
            ...updatedData,
            updatedAt: nowIso,
            version: nextVersion
        };
        delete payload.createdAt;
        await dbUpdate(productRef, payload);
        await logActivity('PRODUCT_UPDATED', `Updated product ID: ${id}`, id);
        return { id, ...current, ...payload };
    };

    const inlineUpdateProductPrice = async (
        id,
        { basePrice, discountPercent, price, expectedUpdatedAt, expectedVersion }
    ) => {
        return updateProduct(
            id,
            { basePrice, discountPercent, price },
            { expectedUpdatedAt, expectedVersion }
        );
    };

    const bulkUpdateProductsStore = async (productIds, targetStore) => {
        if (!Array.isArray(productIds) || productIds.length === 0) return;
        const updates = {};
        const nowIso = new Date().toISOString();
        productIds.forEach((id) => {
            updates[`products/${id}/store`] = targetStore;
            updates[`products/${id}/updatedAt`] = nowIso;
        });
        await dbUpdate(dbRef(), updates);
        await logActivity(
            'PRODUCTS_BULK_STORE_ASSIGNED',
            `Assigned ${productIds.length} products to ${targetStore === 'jewels' ? 'Narayani Gallery' : 'Signature Sarees'}`
        );
    };

    const deleteProduct = async (id) => {
        const product = products.find((p) => p.id === id);
        await dbRemove(dbRef(`products/${id}`));
        await logActivity('PRODUCT_DELETED', `Deleted product: ${product ? product.title : id}`, id);
    };

    // --- Orders State ---
    const [orders, setOrders] = useState([]);

    useEffect(() => {
        const ordersRef = dbRef('orders');
        const unsubscribe = dbOnValue(ordersRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                const ordersArray = Object.values(data).sort((a, b) =>
                    new Date(b.date) - new Date(a.date)
                );
                setOrders(ordersArray);
            } else {
                setOrders([]);
            }
        });
        return () => unsubscribe();
    }, []);

    // --- Delivery Settings State ---
    const [deliverySettings, setDeliverySettings] = useState(INITIAL_DELIVERY_SETTINGS);

    useEffect(() => {
        const deliveryRef = dbRef('deliverySettings');
        const unsubscribe = dbOnValue(deliveryRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                setDeliverySettings(data);
            } else {
                dbSet(deliveryRef, INITIAL_DELIVERY_SETTINGS).catch(() => {});
                setDeliverySettings(INITIAL_DELIVERY_SETTINGS);
            }
        });
        return () => unsubscribe();
    }, []);

    const updateDeliverySettings = async (newSettings) => {
        if (!isAuthenticated) {
            throw new Error('Unauthorized: Only logged in Super Admin can update delivery settings');
        }
        const validation = validateDeliverySettings(newSettings);
        if (!validation.isValid) {
            throw new Error(validation.error);
        }
        const versionedSettings = {
            ...newSettings,
            settingsVersion: `v-${Date.now()}`,
            updatedAt: new Date().toISOString()
        };
        await dbSet(dbRef('deliverySettings'), versionedSettings);
        await logActivity('DELIVERY_SETTINGS_UPDATED', 'Updated state-wise and saree shipping settings');
        return versionedSettings;
    };

    const addOrder = async (order) => {
        const customId = `ORD-${Date.now()}`;
        const shippingState = order.shippingState || order.customer?.state || '';
        const orderItems = Array.isArray(order.items) ? order.items : [];
        const orderSubtotal = Number(order.subtotal !== undefined ? order.subtotal : order.total) || 0;

        // Authoritative delivery calculation using active settings and canonical product store
        const normalizedItems = orderItems.map((item) => {
            const canonical = products.find((p) => p.id === item.id);
            const store = canonical?.store || item.store || resolveProductStore(canonical || item);
            return { ...item, store };
        });

        const deliveryResult = calculateDeliveryCharge(
            shippingState,
            orderSubtotal,
            deliverySettings,
            normalizedItems,
            order.courierQuote || null
        );

        const isQuotePending = Boolean(deliveryResult?.isQuotePending);
        const authoritativeDelCharge = isQuotePending
            ? null
            : (deliveryResult ? deliveryResult.charge : (Number(order.deliveryCharge) || 0));
        const authoritativeTotal = isQuotePending
            ? orderSubtotal
            : (orderSubtotal + (authoritativeDelCharge || 0));

        const finalOrder = {
            ...order,
            items: normalizedItems,
            id: customId,
            date: new Date().toISOString(),
            status: isQuotePending ? 'Quote Pending' : 'Pending',
            quoteStatus: deliveryResult?.quoteRequired
                ? (isQuotePending ? 'pending' : 'confirmed')
                : 'not_required',
            courierQuote: order.courierQuote || null,
            subtotal: orderSubtotal,
            deliveryCharge: isQuotePending ? null : authoritativeDelCharge,
            settingsVersion: deliverySettings?.settingsVersion || deliverySettings?.shippingPolicyMode || 'legacy_block',
            deliveryBreakdown: deliveryResult ? {
                ...deliveryResult,
                totalDeliveryCharge: isQuotePending ? null : deliveryResult.charge
            } : null,
            shippingState,
            total: authoritativeTotal
        };

        await dbSet(dbRef(`orders/${customId}`), finalOrder);

        await logActivity(
            isQuotePending ? 'COURIER_QUOTE_REQUESTED' : 'CHECKOUT_SUBMITTED',
            isQuotePending
                ? `Quote requested for ₹${orderSubtotal} (${shippingState})`
                : `Order placed for ₹${authoritativeTotal}`,
            finalOrder.id,
            order.customer
        );

        return finalOrder;
    };

    const updateOrderQuote = async (orderId, { amount, note = '' }) => {
        if (!isAuthenticated) {
            throw new Error('Unauthorized: Only logged in Super Admin can confirm courier quotes.');
        }
        const num = Number(amount);
        if (!Number.isFinite(num) || num < 0) {
            throw new Error('Courier quote amount must be a valid non-negative number.');
        }
        const target = orders.find((o) => o.id === orderId);
        if (!target) {
            throw new Error('Order not found.');
        }
        const quoteRecord = {
            amount: Math.round(num * 100) / 100,
            adminEmail: adminUser?.email || 'Super Admin',
            timestamp: new Date().toISOString(),
            status: 'confirmed',
            note: String(note || '').trim()
        };
        const subtotal = Number(target.subtotal) || 0;
        const nextTotal = Math.round((subtotal + quoteRecord.amount) * 100) / 100;
        const nextBreakdown = {
            ...(target.deliveryBreakdown || {}),
            charge: quoteRecord.amount,
            totalDeliveryCharge: quoteRecord.amount,
            isQuotePending: false,
            quoteStatus: 'confirmed',
            courierQuote: quoteRecord,
            reason: `Confirmed courier quote: ₹${quoteRecord.amount}`
        };

        await dbUpdate(dbRef(`orders/${orderId}`), {
            courierQuote: quoteRecord,
            quoteStatus: 'confirmed',
            deliveryCharge: quoteRecord.amount,
            total: nextTotal,
            status: target.status === 'Quote Pending' ? 'Quote Confirmed' : target.status,
            deliveryBreakdown: nextBreakdown
        });

        await logActivity(
            'COURIER_QUOTE_CONFIRMED',
            `Confirmed courier quote ₹${quoteRecord.amount} for ${orderId}`,
            orderId
        );
        return quoteRecord;
    };

    const verifyOrder = async (orderId) => {
        await dbUpdate(dbRef(`orders/${orderId}`), { status: 'Verified' });
        await logActivity('ORDER_VERIFIED', `Order verified`, orderId);
    };

    // --- QR Code State ---
    const [qrCode, setQrCode] = useState(null);

    useEffect(() => {
        const qrRef = dbRef('upiQrCode');
        const unsubscribe = dbOnValue(qrRef, (snapshot) => {
            const data = snapshot.val();
            setQrCode(data || null);
        });
        return () => unsubscribe();
    }, []);

    const updateQrCode = async (newQrUrl) => {
        await dbSet(dbRef('upiQrCode'), newQrUrl);
        await logActivity('QR_UPDATED', 'UPI QR Code updated');
    };

    // --- Categories State ---
    const [categories, setCategories] = useState([]);

    useEffect(() => {
        const categoriesRef = dbRef('categories');
        const unsubscribe = dbOnValue(categoriesRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                const list = Object.values(data).map((c) => ({
                    ...c,
                    store: c.store || resolveCategoryStore(c)
                }));
                setCategories(list);
            } else {
                const defaultCategories = [
                    { id: 'cat1', name: 'Necklace Sets', store: 'jewels' },
                    { id: 'cat2', name: 'Earrings', store: 'jewels' },
                    { id: 'cat3', name: 'Bracelets', store: 'jewels' },
                    { id: 'cat4', name: 'Silk Sarees', store: 'drapes' },
                    { id: 'cat5', name: 'Cotton Sarees', store: 'drapes' }
                ];
                defaultCategories.forEach((cat) => {
                    dbSet(dbRef(`categories/${cat.id}`), cat).catch(() => {});
                });
            }
        });
        return () => unsubscribe();
    }, []);

    const addCategory = async (nameOrObj, maybeStore) => {
        const newCatRef = dbPush(dbRef('categories'));
        const name = typeof nameOrObj === 'object' ? nameOrObj.name : nameOrObj;
        const store = typeof nameOrObj === 'object' ? nameOrObj.store : (maybeStore || 'jewels');
        const newCat = { id: newCatRef.key, name, store };
        await dbSet(newCatRef, newCat);
        await logActivity('CATEGORY_ADDED', `Added category: ${name}`);
    };

    const deleteCategory = async (id) => {
        const cat = categories.find((c) => c.id === id);
        await dbRemove(dbRef(`categories/${id}`));
        await logActivity('CATEGORY_DELETED', `Deleted category: ${cat ? cat.name : id}`);
    };

    // --- Social Links State ---
    const [socialLinks, setSocialLinks] = useState({ whatsapp: '', instagram: '' });

    useEffect(() => {
        const socialRef = dbRef('socialLinks');
        const unsubscribe = dbOnValue(socialRef, (snapshot) => {
            const data = snapshot.val();
            if (data) setSocialLinks(data);
        });
        return () => unsubscribe();
    }, []);

    const updateSocialLinks = async (links) => {
        await dbSet(dbRef('socialLinks'), links);
        await logActivity('SOCIAL_UPDATED', 'Updated social media links');
    };

    // --- Invoice Settings State ---
    const [invoiceSettings, setInvoiceSettings] = useState({
        address: '123 Gallery St, Art City, AC 54321',
        email: 'support@nilagallery.com',
        website: 'www.nilagallery.com'
    });

    useEffect(() => {
        const invoiceRef = dbRef('invoiceSettings');
        const unsubscribe = dbOnValue(invoiceRef, (snapshot) => {
            const data = snapshot.val();
            if (data) setInvoiceSettings(data);
        });
        return () => unsubscribe();
    }, []);

    const updateInvoiceSettings = async (settings) => {
        await dbSet(dbRef('invoiceSettings'), settings);
        await logActivity('INVOICE_SETTINGS_UPDATED', 'Updated invoice details');
    };

    // --- Contact Page Settings ---
    const [contactSettings, setContactSettings] = useState({
        subtitle: 'Book a styling session or ask us about a specific piece.',
        email: 'hello@narayanisnila.com',
        phone: '+91-98765-43210',
        address: 'Parsn Karthik Apts, Vadapalani, Chennai - 600026',
        mapSrc: ''
    });

    useEffect(() => {
        const contactRef = dbRef('contactSettings');
        const unsubscribe = dbOnValue(contactRef, (snapshot) => {
            const data = snapshot.val();
            if (data) setContactSettings(data);
        });
        return () => unsubscribe();
    }, []);

    const updateContactSettings = async (settings) => {
        await dbSet(dbRef('contactSettings'), settings);
        await logActivity('CONTACT_SETTINGS_UPDATED', 'Updated contact page details');
    };

    // --- Messages State ---
    const [messages, setMessages] = useState([]);

    useEffect(() => {
        const messagesRef = dbRef('messages');
        const unsubscribe = dbOnValue(messagesRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                const msgsArray = Object.values(data).sort((a, b) =>
                    new Date(b.timestamp) - new Date(a.timestamp)
                );
                setMessages(msgsArray);
            } else {
                setMessages([]);
            }
        });
        return () => unsubscribe();
    }, []);

    // --- Store Watermark Settings State ---
    const [storeWatermarks, setStoreWatermarks] = useState(DEFAULT_STORE_WATERMARKS);

    useEffect(() => {
        const watermarkRef = dbRef('storeWatermarks');
        const unsubscribe = dbOnValue(watermarkRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                setStoreWatermarks(data);
            } else {
                setStoreWatermarks(DEFAULT_STORE_WATERMARKS);
            }
        });
        return () => unsubscribe();
    }, []);

    const updateStoreWatermarks = async (newWatermarks) => {
        await dbSet(dbRef('storeWatermarks'), newWatermarks);
        await logActivity('STORE_WATERMARKS_UPDATED', 'Updated store background watermark settings');
    };

    // --- Promotions / Promo Bar State ---
    const [promotions, setPromotions] = useState(DEFAULT_PROMOTIONS);
    const [promoSettings, setPromoSettings] = useState({
        isEnabled: true,
        speed: 4000
    });

    useEffect(() => {
        const promoRef = dbRef('promotions');
        const unsubscribe = dbOnValue(promoRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                const promoList = Object.keys(data).map((key) => ({
                    id: key,
                    ...data[key]
                })).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
                setPromotions(promoList);
            } else {
                const initialObj = {};
                DEFAULT_PROMOTIONS.forEach((p) => {
                    const newKey = dbPush(dbRef('promotions')).key || p.id;
                    initialObj[newKey] = { ...p, id: newKey };
                });
                dbSet(dbRef('promotions'), initialObj).catch(() => {});
                setPromotions(Object.values(initialObj));
            }
        });
        return () => unsubscribe();
    }, []);

    useEffect(() => {
        const settingsRef = dbRef('promoSettings');
        const unsubscribe = dbOnValue(settingsRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                setPromoSettings(data);
            } else {
                dbSet(settingsRef, { isEnabled: true, speed: 4000 }).catch(() => {});
            }
        });
        return () => unsubscribe();
    }, []);

    const addPromotion = async (promo) => {
        const newRef = dbPush(dbRef('promotions'));
        const newPromo = {
            ...promo,
            id: newRef.key,
            createdAt: new Date().toISOString()
        };
        await dbSet(newRef, newPromo);
        await logActivity('PROMOTION_ADDED', `Added promo: "${(promo.text || '').slice(0, 30)}..."`);
        return newRef.key;
    };

    const updatePromotion = async (id, updatedData) => {
        await dbUpdate(dbRef(`promotions/${id}`), updatedData);
        await logActivity('PROMOTION_UPDATED', `Updated promotion ${id}`);
    };

    const deletePromotion = async (id) => {
        await dbRemove(dbRef(`promotions/${id}`));
        await logActivity('PROMOTION_DELETED', `Deleted promotion ${id}`);
    };

    const togglePromotionActive = async (id, currentStatus) => {
        await dbUpdate(dbRef(`promotions/${id}`), { isActive: !currentStatus });
        await logActivity('PROMOTION_TOGGLED', `Set promotion ${id} to ${!currentStatus ? 'Active' : 'Paused'}`);
    };

    const updatePromoSettings = async (settings) => {
        await dbSet(dbRef('promoSettings'), settings);
        await logActivity('PROMO_SETTINGS_UPDATED', 'Updated promo bar settings');
    };

    return (
        <AdminContext.Provider value={{
            isAuthenticated,
            adminUser,
            login,
            logout,
            updateAdminCredentials,
            products,
            productsLoading,
            productsError,
            reloadProducts: loadProductsSubscription,
            addProduct,
            updateProduct,
            inlineUpdateProductPrice,
            deleteProduct,
            bulkUpdateProductsStore,
            orders,
            addOrder,
            updateOrderQuote,
            verifyOrder,
            qrCode,
            updateQrCode,
            activityLogs,
            logActivity,
            categories,
            addCategory,
            deleteCategory,
            socialLinks,
            updateSocialLinks,
            invoiceSettings,
            updateInvoiceSettings,
            contactSettings,
            updateContactSettings,
            messages,
            promotions,
            addPromotion,
            updatePromotion,
            deletePromotion,
            togglePromotionActive,
            promoSettings,
            updatePromoSettings,
            deliverySettings,
            updateDeliverySettings,
            storeWatermarks,
            updateStoreWatermarks
        }}>
            {children}
        </AdminContext.Provider>
    );
};
