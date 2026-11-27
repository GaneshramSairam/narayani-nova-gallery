import React, { useState, useMemo, useRef, useEffect } from 'react';
import { STORES, resolveProductStore } from '../../utils/storeConstants';
import { filterProducts, sortProducts } from '../../utils/productUtils';
import { calculateSellingPrice, validateProductPricing } from '../../utils/pricingUtils';
import ProductEditor from './ProductEditor';
import ProductList from './ProductList';

const createEmptyDraft = (categories = [], retain = false, prevStore = STORES.JEWELS, prevCat = '') => {
    const store = retain ? prevStore : STORES.JEWELS;
    const storeCats = categories.filter((c) => (c.store || STORES.JEWELS) === store);
    const category = retain && prevCat ? prevCat : (storeCats[0]?.name || '');
    return {
        title: '',
        artist: '',
        basePrice: '',
        discountPercent: '0',
        price: '',
        store,
        category,
        description: '',
        imageUrl: '',
        images: [],
        isNewArrival: false,
        keywords: '',
        stock: 1
    };
};

const productToDraft = (product) => ({
    title: product.title || '',
    artist: product.artist || '',
    basePrice: String(product.basePrice ?? product.price ?? ''),
    discountPercent: String(product.discountPercent ?? 0),
    price: String(product.price ?? ''),
    store: product.store || resolveProductStore(product),
    category: product.category || '',
    description: product.description || '',
    imageUrl: product.imageUrl || (product.images && product.images[0]) || '',
    images: Array.isArray(product.images)
        ? [...product.images]
        : (product.imageUrl ? [product.imageUrl] : []),
    isNewArrival: Boolean(product.isNewArrival),
    keywords: product.keywords || '',
    stock: product.stock ?? 1
});

const ProductWorkspace = ({
    products,
    productsLoading,
    productsError,
    reloadProducts,
    categories,
    addProduct,
    updateProduct,
    inlineUpdateProductPrice,
    deleteProduct
}) => {
    const [selectedProductId, setSelectedProductId] = useState(null);
    const [draft, setDraft] = useState(() => createEmptyDraft(categories));
    const [baselineSnapshot, setBaselineSnapshot] = useState(() => JSON.stringify(createEmptyDraft(categories)));
    const [editingVersionInfo, setEditingVersionInfo] = useState({ updatedAt: '', version: 1, title: '' });

    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState('');
    const [saveSuccessMsg, setSaveSuccessMsg] = useState('');
    const [justSavedId, setJustSavedId] = useState(null);
    const [retainStoreCategory, setRetainStoreCategory] = useState(false);

    // Search, filter, sort, pagination
    const [search, setSearch] = useState('');
    const [storeFilter, setStoreFilter] = useState('all');
    const [categoryFilter, setCategoryFilter] = useState('All');
    const [sortBy, setSortBy] = useState('recently_updated');
    const [page, setPage] = useState(1);

    // Mobile stacked/full-screen editor toggle & scroll preservation
    const [isMobileEditorOpen, setIsMobileEditorOpen] = useState(false);
    const listScrollRef = useRef(null);
    const savedScrollTopRef = useRef(0);

    // Unsaved draft prompt state
    const [pendingAction, setPendingAction] = useState(null);

    const isDirty = useMemo(() => {
        return JSON.stringify(draft) !== baselineSnapshot;
    }, [draft, baselineSnapshot]);

    const selectedProduct = useMemo(
        () => products.find((p) => p.id === selectedProductId) || null,
        [products, selectedProductId]
    );

    const externalConflict = useMemo(() => {
        if (!selectedProduct || !isDirty) return false;
        return (
            (editingVersionInfo.updatedAt &&
                selectedProduct.updatedAt &&
                selectedProduct.updatedAt !== editingVersionInfo.updatedAt) ||
            (editingVersionInfo.version !== undefined &&
                selectedProduct.version !== undefined &&
                selectedProduct.version !== editingVersionInfo.version)
        );
    }, [selectedProduct, isDirty, editingVersionInfo]);

    const filteredAndSorted = useMemo(() => {
        const filtered = filterProducts(products, { search, storeFilter, categoryFilter });
        return sortProducts(filtered, sortBy);
    }, [products, search, storeFilter, categoryFilter, sortBy]);

    const isSelectedHiddenByFilter = Boolean(
        selectedProduct && !filteredAndSorted.some((p) => p.id === selectedProduct.id)
    );

    useEffect(() => {
        if (!isMobileEditorOpen && listScrollRef.current && savedScrollTopRef.current > 0) {
            listScrollRef.current.scrollTop = savedScrollTopRef.current;
        }
    }, [isMobileEditorOpen]);

    const loadProductIntoEditor = (product) => {
        if (listScrollRef.current) {
            savedScrollTopRef.current = listScrollRef.current.scrollTop;
        }
        const nextDraft = productToDraft(product);
        setSelectedProductId(product.id);
        setDraft(nextDraft);
        setBaselineSnapshot(JSON.stringify(nextDraft));
        setEditingVersionInfo({
            updatedAt: product.updatedAt || '',
            version: product.version ?? 1,
            title: product.title || ''
        });
        setSaveError('');
        setSaveSuccessMsg('');
        setIsMobileEditorOpen(true);
    };

    const startNewProduct = () => {
        const nextDraft = createEmptyDraft(categories, false);
        setSelectedProductId(null);
        setDraft(nextDraft);
        setBaselineSnapshot(JSON.stringify(nextDraft));
        setEditingVersionInfo({ updatedAt: '', version: 1, title: '' });
        setSaveError('');
        setSaveSuccessMsg('');
        setIsMobileEditorOpen(true);
    };

    const guardNavigation = (actionFn) => {
        if (isDirty) {
            setPendingAction(() => actionFn);
            return;
        }
        actionFn();
    };

    const handlePersist = async ({ pricing, addAnother }) => {
        if (saving) return false;
        setSaving(true);
        setSaveError('');
        setSaveSuccessMsg('');

        const images = Array.isArray(draft.images) && draft.images.length > 0
            ? draft.images
            : (draft.imageUrl ? [draft.imageUrl] : []);

        const payload = {
            title: String(draft.title || '').trim(),
            artist: String(draft.artist || '').trim(),
            store: draft.store || STORES.JEWELS,
            category: draft.category,
            basePrice: pricing.basePrice,
            discountPercent: pricing.discountPercent,
            price: pricing.price,
            stock: Math.max(0, parseInt(draft.stock, 10) || 0),
            isNewArrival: Boolean(draft.isNewArrival),
            keywords: String(draft.keywords || '').trim(),
            description: String(draft.description || '').trim(),
            images,
            imageUrl: draft.imageUrl && images.includes(draft.imageUrl) ? draft.imageUrl : (images[0] || '')
        };

        try {
            let saved;
            if (selectedProductId) {
                saved = await updateProduct(selectedProductId, payload, {
                    expectedUpdatedAt: editingVersionInfo.updatedAt,
                    expectedVersion: editingVersionInfo.version
                });
            } else {
                saved = await addProduct(payload);
            }

            setJustSavedId(saved.id);
            setTimeout(() => setJustSavedId((cur) => (cur === saved.id ? null : cur)), 3000);

            if (addAnother) {
                const fresh = createEmptyDraft(
                    categories,
                    retainStoreCategory,
                    payload.store,
                    payload.category
                );
                setSelectedProductId(null);
                setDraft(fresh);
                setBaselineSnapshot(JSON.stringify(fresh));
                setEditingVersionInfo({ updatedAt: '', version: 1, title: '' });
                setSaveSuccessMsg(`Saved "${payload.title}". Ready to add next product.`);
            } else {
                const updatedDraft = productToDraft(saved);
                setSelectedProductId(saved.id);
                setDraft(updatedDraft);
                setBaselineSnapshot(JSON.stringify(updatedDraft));
                setEditingVersionInfo({
                    updatedAt: saved.updatedAt || '',
                    version: saved.version ?? 1,
                    title: saved.title || ''
                });
                setSaveSuccessMsg(`Saved "${payload.title}" successfully.`);
                setPage(1);
            }
            return true;
        } catch (err) {
            setSaveError(err?.message || 'Failed to save product. Your draft has been preserved.');
            return false;
        } finally {
            setSaving(false);
        }
    };

    const handleInlineSavePrice = async (product, pricePayload) => {
        const saved = await inlineUpdateProductPrice(product.id, pricePayload);
        setSelectedProductId(product.id);
        setJustSavedId(product.id);
        setTimeout(() => setJustSavedId((cur) => (cur === product.id ? null : cur)), 3000);
        // If this product is loaded and clean in the left editor, sync it without clobbering dirty drafts
        if (selectedProductId === product.id && !isDirty) {
            const refreshed = productToDraft({ ...product, ...saved });
            setDraft(refreshed);
            setBaselineSnapshot(JSON.stringify(refreshed));
            setEditingVersionInfo({
                updatedAt: saved.updatedAt || '',
                version: saved.version ?? (product.version || 1) + 1,
                title: product.title || ''
            });
        }
    };

    const handleDeleteProduct = async (product) => {
        if (!window.confirm(`Delete "${product.title}"? This action cannot be undone.`)) return;
        try {
            await deleteProduct(product.id);
            if (selectedProductId === product.id) {
                startNewProduct();
                setIsMobileEditorOpen(false);
            }
        } catch (err) {
            setSaveError(err?.message || 'Failed to delete product.');
        }
    };

    const handleShowSelectedProduct = () => {
        if (!selectedProduct) return;
        setSearch('');
        setStoreFilter('all');
        setCategoryFilter('All');
        const allSorted = sortProducts(products, sortBy);
        const idx = allSorted.findIndex((p) => p.id === selectedProduct.id);
        if (idx >= 0) {
            setPage(Math.floor(idx / 25) + 1);
        }
    };

    const handlePendingSaveAndContinue = async () => {
        const pricingCheck = validateProductPricing({
            basePrice: draft.basePrice,
            discountPercent: draft.discountPercent,
            sellingPrice: draft.price || calculateSellingPrice(draft.basePrice, draft.discountPercent),
            mode: 'discount',
            allowZeroPrice: false
        });
        if (!pricingCheck.isValid) {
            setSaveError(pricingCheck.error);
            setPendingAction(null);
            return;
        }
        const ok = await handlePersist({ pricing: pricingCheck, addAnother: false });
        if (ok && pendingAction) {
            const act = pendingAction;
            setPendingAction(null);
            act();
        }
    };

    return (
        <div className={`pw-workspace ${isMobileEditorOpen ? 'mobile-editor-open' : 'mobile-list-open'}`}>
            <ProductEditor
                draft={draft}
                isEditing={Boolean(selectedProductId)}
                editingProductTitle={editingVersionInfo.title}
                isDirty={isDirty}
                saving={saving}
                saveError={saveError}
                saveSuccessMsg={saveSuccessMsg}
                externalConflict={externalConflict}
                onReloadLatest={() => selectedProduct && loadProductIntoEditor(selectedProduct)}
                categories={categories}
                onChangeDraft={(next) => {
                    setSaveSuccessMsg('');
                    setDraft(next);
                }}
                onSubmit={handlePersist}
                onCancel={() => {
                    if (selectedProduct) {
                        loadProductIntoEditor(selectedProduct);
                    } else {
                        startNewProduct();
                    }
                }}
                onNewProduct={() => guardNavigation(startNewProduct)}
                onBackToList={() => guardNavigation(() => setIsMobileEditorOpen(false))}
                retainStoreCategory={retainStoreCategory}
                onToggleRetainStoreCategory={setRetainStoreCategory}
                isMobileEditorView={isMobileEditorOpen}
            />

            <ProductList
                totalCatalogCount={products.length}
                filteredProducts={filteredAndSorted}
                loading={productsLoading}
                error={productsError}
                onRetryLoad={reloadProducts}
                search={search}
                onSearchChange={(val) => {
                    setSearch(val);
                    setPage(1);
                }}
                storeFilter={storeFilter}
                onStoreFilterChange={(val) => {
                    setStoreFilter(val);
                    setCategoryFilter('All');
                    setPage(1);
                }}
                categoryFilter={categoryFilter}
                onCategoryFilterChange={(val) => {
                    setCategoryFilter(val);
                    setPage(1);
                }}
                sortBy={sortBy}
                onSortByChange={(val) => {
                    setSortBy(val);
                    setPage(1);
                }}
                onClearFilters={() => {
                    setSearch('');
                    setStoreFilter('all');
                    setCategoryFilter('All');
                    setPage(1);
                }}
                categories={categories}
                selectedProductId={selectedProductId}
                justSavedId={justSavedId}
                isSelectedHiddenByFilter={isSelectedHiddenByFilter}
                onShowSelectedProduct={handleShowSelectedProduct}
                onSelectProduct={(p) => guardNavigation(() => loadProductIntoEditor(p))}
                onInlineSavePrice={handleInlineSavePrice}
                onDeleteProduct={handleDeleteProduct}
                page={page}
                onPageChange={setPage}
                listScrollRef={listScrollRef}
            />

            {pendingAction && (
                <div className="pw-modal-backdrop" role="dialog" aria-modal="true" aria-label="Unsaved changes">
                    <div className="pw-modal-card">
                        <h4>Unsaved Changes</h4>
                        <p>You have unsaved edits in the product editor. What would you like to do?</p>
                        <div className="pw-modal-actions">
                            <button type="button" className="save-btn" onClick={handlePendingSaveAndContinue} disabled={saving}>
                                Save
                            </button>
                            <button
                                type="button"
                                className="delete-btn"
                                onClick={() => {
                                    const act = pendingAction;
                                    setPendingAction(null);
                                    act();
                                }}
                            >
                                Discard
                            </button>
                            <button type="button" className="cancel-btn" onClick={() => setPendingAction(null)}>
                                Keep Editing
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProductWorkspace;
