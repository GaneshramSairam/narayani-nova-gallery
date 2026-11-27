import React, { useState } from 'react';
import { STORES, STORE_CONFIG } from '../../utils/storeConstants';
import {
    calculateSellingPrice,
    deriveDiscountFromSellingPrice,
    validateProductPricing,
    formatPriceDisplay
} from '../../utils/pricingUtils';
import ProductImageManager from './ProductImageManager';

const ProductEditor = ({
    draft,
    isEditing,
    editingProductTitle,
    isDirty,
    saving,
    saveError,
    saveSuccessMsg,
    externalConflict,
    onReloadLatest,
    categories,
    onChangeDraft,
    onSubmit,
    onCancel,
    onNewProduct,
    onBackToList,
    retainStoreCategory,
    onToggleRetainStoreCategory,
    isMobileEditorView
}) => {
    const [priceEditMode, setPriceEditMode] = useState('discount'); // 'discount' | 'sellingPrice'
    const [validationError, setValidationError] = useState('');

    const storeCategories = categories.filter((c) => (c.store || STORES.JEWELS) === (draft.store || STORES.JEWELS));
    const hasCurrentCategory = storeCategories.some((c) => c.name === draft.category);

    const handleField = (field, value) => {
        setValidationError('');
        onChangeDraft({ ...draft, [field]: value });
    };

    const handleStoreChange = (nextStore) => {
        setValidationError('');
        const nextCats = categories.filter((c) => (c.store || STORES.JEWELS) === nextStore);
        const keepCat = nextCats.some((c) => c.name === draft.category)
            ? draft.category
            : (nextCats[0]?.name || '');
        onChangeDraft({
            ...draft,
            store: nextStore,
            category: keepCat
        });
    };

    const handleMrpChange = (val) => {
        setValidationError('');
        const numMrp = Number(val);
        if (Number.isFinite(numMrp) && numMrp > 0) {
            if (priceEditMode === 'sellingPrice') {
                const sp = Number(draft.price);
                const disc = Number.isFinite(sp) && sp >= 0 && sp <= numMrp
                    ? deriveDiscountFromSellingPrice(numMrp, sp)
                    : (Number(draft.discountPercent) || 0);
                onChangeDraft({ ...draft, basePrice: val, discountPercent: String(disc) });
                return;
            }
            const nextPrice = calculateSellingPrice(numMrp, Number(draft.discountPercent) || 0);
            onChangeDraft({ ...draft, basePrice: val, price: String(nextPrice) });
            return;
        }
        onChangeDraft({ ...draft, basePrice: val });
    };

    const handleDiscountChange = (val) => {
        setValidationError('');
        setPriceEditMode('discount');
        const numMrp = Number(draft.basePrice);
        const numDisc = Number(val);
        const nextPrice = Number.isFinite(numMrp) && numMrp > 0 && Number.isFinite(numDisc)
            ? String(calculateSellingPrice(numMrp, numDisc))
            : draft.price;
        onChangeDraft({ ...draft, discountPercent: val, price: nextPrice });
    };

    const handleSellingPriceChange = (val) => {
        setValidationError('');
        setPriceEditMode('sellingPrice');
        const numMrp = Number(draft.basePrice);
        const numSp = Number(val);
        let nextDisc = draft.discountPercent;
        if (Number.isFinite(numMrp) && numMrp > 0 && Number.isFinite(numSp) && numSp >= 0 && numSp <= numMrp) {
            nextDisc = String(deriveDiscountFromSellingPrice(numMrp, numSp));
        }
        onChangeDraft({ ...draft, price: val, discountPercent: nextDisc });
    };

    const validateAndSubmit = (addAnother = false) => {
        if (saving) return;
        if (!String(draft.title || '').trim()) {
            setValidationError('Product Name is required.');
            return;
        }
        if (!String(draft.category || '').trim()) {
            setValidationError('Category is required.');
            return;
        }
        const pricingCheck = validateProductPricing({
            basePrice: draft.basePrice,
            discountPercent: draft.discountPercent,
            sellingPrice: draft.price,
            mode: priceEditMode,
            allowZeroPrice: false
        });
        if (!pricingCheck.isValid) {
            setValidationError(pricingCheck.error);
            return;
        }
        setValidationError('');
        onSubmit({
            pricing: pricingCheck,
            addAnother
        });
    };

    const previewPrice = calculateSellingPrice(
        Number(draft.basePrice) || 0,
        Number(draft.discountPercent) || 0
    );
    const displayImages = Array.isArray(draft.images) && draft.images.length > 0
        ? draft.images
        : (draft.imageUrl ? [draft.imageUrl] : []);
    const previewThumb = draft.imageUrl || displayImages[0] || '';

    return (
        <section className="pw-editor-pane" aria-label={isEditing ? `Editing ${editingProductTitle}` : 'Add New Product'}>
            <div className="pw-editor-header">
                <div className="pw-editor-title-row">
                    {isMobileEditorView && (
                        <button
                            type="button"
                            className="pw-back-btn"
                            onClick={onBackToList}
                        >
                            ← Back to Products
                        </button>
                    )}
                    <div>
                        <span className={`pw-mode-pill ${isEditing ? 'editing' : 'creating'}`}>
                            {isEditing ? 'Editing Product' : 'Add New Product'}
                        </span>
                        <h3 className="pw-editor-heading">
                            {isEditing ? (editingProductTitle || 'Untitled Product') : 'Create New Listing'}
                        </h3>
                    </div>
                </div>
                <button
                    type="button"
                    className="pw-new-btn"
                    onClick={onNewProduct}
                    disabled={saving}
                >
                    + New Product
                </button>
            </div>

            {externalConflict && (
                <div className="pw-banner pw-banner-warn" role="alert">
                    <span>This product was updated in another session while you were editing.</span>
                    <button type="button" className="pw-link-btn" onClick={onReloadLatest}>
                        Reload Latest
                    </button>
                </div>
            )}

            {(validationError || saveError) && (
                <div className="pw-banner pw-banner-error" role="alert">
                    {validationError || saveError}
                </div>
            )}

            {saveSuccessMsg && (
                <div className="pw-banner pw-banner-success" role="status">
                    {saveSuccessMsg}
                </div>
            )}

            <div className="pw-editor-scroll">
                <div className="pw-preview-strip">
                    {previewThumb ? (
                        <img src={previewThumb} alt={draft.title || 'Selected product'} className="pw-preview-img" />
                    ) : (
                        <div className="pw-preview-placeholder">No Image</div>
                    )}
                    <div className="pw-preview-meta">
                        <div className="pw-preview-name">{draft.title || 'New Product'}</div>
                        <div className="pw-preview-sub">
                            {STORE_CONFIG[draft.store]?.name || 'Narayani Gallery'} • {draft.category || 'Uncategorized'}
                            {draft.artist ? ` • Code: ${draft.artist}` : ''}
                        </div>
                        <div className="pw-preview-price">
                            Selling: ₹{formatPriceDisplay(priceEditMode === 'sellingPrice' ? draft.price : previewPrice)}
                            {Number(draft.discountPercent) > 0 && (
                                <span className="pw-preview-mrp"> (MRP ₹{formatPriceDisplay(draft.basePrice)})</span>
                            )}
                        </div>
                    </div>
                </div>

                <form
                    className="pw-form"
                    onSubmit={(e) => {
                        e.preventDefault();
                        validateAndSubmit(false);
                    }}
                    noValidate
                >
                    <div className="pw-form-grid">
                        <div className="pw-field pw-col-2">
                            <label htmlFor="pw-title">Product Name *</label>
                            <input
                                id="pw-title"
                                type="text"
                                value={draft.title || ''}
                                onChange={(e) => handleField('title', e.target.value)}
                                placeholder="e.g. Kanchipuram Silk Saree"
                                required
                                disabled={saving}
                            />
                        </div>

                        <div className="pw-field">
                            <label htmlFor="pw-code">Product Code</label>
                            <input
                                id="pw-code"
                                type="text"
                                value={draft.artist || ''}
                                onChange={(e) => handleField('artist', e.target.value)}
                                placeholder="e.g. SS-101"
                                disabled={saving}
                            />
                        </div>

                        <div className="pw-field">
                            <label htmlFor="pw-store">Store *</label>
                            <select
                                id="pw-store"
                                value={draft.store || STORES.JEWELS}
                                onChange={(e) => handleStoreChange(e.target.value)}
                                disabled={saving}
                            >
                                <option value={STORES.JEWELS}>{STORE_CONFIG.jewels.name} (Jewellery)</option>
                                <option value={STORES.DRAPES}>{STORE_CONFIG.drapes.name} (Sarees)</option>
                            </select>
                        </div>

                        <div className="pw-field">
                            <label htmlFor="pw-category">Category *</label>
                            <select
                                id="pw-category"
                                value={draft.category || ''}
                                onChange={(e) => handleField('category', e.target.value)}
                                required
                                disabled={saving}
                            >
                                <option value="">Select Category</option>
                                {storeCategories.map((cat) => (
                                    <option key={cat.id} value={cat.name}>{cat.name}</option>
                                ))}
                                {!hasCurrentCategory && draft.category && (
                                    <option value={draft.category}>{draft.category} (Legacy)</option>
                                )}
                            </select>
                        </div>

                        <div className="pw-field">
                            <label htmlFor="pw-mrp">Base Price / MRP (₹) *</label>
                            <input
                                id="pw-mrp"
                                type="number"
                                min="1"
                                step="any"
                                value={draft.basePrice ?? ''}
                                onChange={(e) => handleMrpChange(e.target.value)}
                                placeholder="1000"
                                required
                                disabled={saving}
                            />
                        </div>

                        <div className="pw-field">
                            <label htmlFor="pw-discount">Discount (%)</label>
                            <input
                                id="pw-discount"
                                type="number"
                                min="0"
                                max="99.99"
                                step="any"
                                value={draft.discountPercent ?? ''}
                                onChange={(e) => handleDiscountChange(e.target.value)}
                                placeholder="0"
                                disabled={saving}
                            />
                        </div>

                        <div className="pw-field">
                            <label htmlFor="pw-selling-price">Selling Price (₹) *</label>
                            <input
                                id="pw-selling-price"
                                type="number"
                                min="1"
                                step="any"
                                value={draft.price ?? ''}
                                onChange={(e) => handleSellingPriceChange(e.target.value)}
                                placeholder="900"
                                disabled={saving}
                            />
                        </div>

                        <div className="pw-field">
                            <label htmlFor="pw-stock">Stock Quantity</label>
                            <input
                                id="pw-stock"
                                type="number"
                                min="0"
                                step="1"
                                value={draft.stock ?? 1}
                                onChange={(e) => handleField('stock', e.target.value)}
                                disabled={saving}
                            />
                        </div>

                        <div className="pw-field pw-col-2">
                            <label htmlFor="pw-keywords">Search Keywords (Optional)</label>
                            <input
                                id="pw-keywords"
                                type="text"
                                value={draft.keywords || ''}
                                onChange={(e) => handleField('keywords', e.target.value)}
                                placeholder="bridal, silk, festive"
                                disabled={saving}
                            />
                        </div>

                        <div className="pw-field pw-col-2 pw-checkbox-row">
                            <input
                                id="pw-new-arrival"
                                type="checkbox"
                                checked={Boolean(draft.isNewArrival)}
                                onChange={(e) => handleField('isNewArrival', e.target.checked)}
                                disabled={saving}
                            />
                            <label htmlFor="pw-new-arrival">Mark as New Arrival</label>
                        </div>

                        <div className="pw-field pw-col-2">
                            <label htmlFor="pw-description">Description</label>
                            <textarea
                                id="pw-description"
                                rows="3"
                                value={draft.description || ''}
                                onChange={(e) => handleField('description', e.target.value)}
                                placeholder="Describe weave, stones, dimensions, or care instructions..."
                                disabled={saving}
                            />
                        </div>
                    </div>

                    <ProductImageManager
                        images={displayImages}
                        primaryImage={draft.imageUrl || ''}
                        onChangeImages={(nextImages, nextPrimary) => {
                            onChangeDraft({
                                ...draft,
                                images: nextImages,
                                imageUrl: nextPrimary || nextImages[0] || ''
                            });
                        }}
                        disabled={saving}
                    />
                </form>
            </div>

            <div className="pw-editor-footer">
                <label className="pw-retain-toggle">
                    <input
                        type="checkbox"
                        checked={retainStoreCategory}
                        onChange={(e) => onToggleRetainStoreCategory(e.target.checked)}
                        disabled={saving}
                    />
                    <span>Keep store &amp; category on Save and Add Another</span>
                </label>

                <div className="pw-footer-buttons">
                    <button
                        type="button"
                        className="save-btn"
                        onClick={() => validateAndSubmit(false)}
                        disabled={saving}
                    >
                        {saving ? 'Saving...' : (isEditing ? 'Update Product' : 'Save Product')}
                    </button>
                    <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => validateAndSubmit(true)}
                        disabled={saving}
                    >
                        {saving ? 'Saving...' : 'Save and Add Another'}
                    </button>
                    {(isEditing || isDirty) && (
                        <button
                            type="button"
                            className="cancel-btn"
                            onClick={onCancel}
                            disabled={saving}
                        >
                            Cancel
                        </button>
                    )}
                </div>
            </div>
        </section>
    );
};

export default ProductEditor;
