import React, { useState } from 'react';
import {
    calculateSellingPrice,
    deriveDiscountFromSellingPrice,
    formatDiscountDisplay,
    formatPriceDisplay,
    validateProductPricing
} from '../../utils/pricingUtils';

const InlinePriceEditor = ({ product, onSavePrice }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [mrp, setMrp] = useState(String(product.basePrice ?? product.price ?? ''));
    const [discount, setDiscount] = useState(String(product.discountPercent ?? 0));
    const [sellingPrice, setSellingPrice] = useState(String(product.price ?? ''));
    const [lastEdited, setLastEdited] = useState('discount'); // 'discount' | 'sellingPrice'
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [savedFeedback, setSavedFeedback] = useState(false);

    const openEditor = (e) => {
        e.stopPropagation();
        const base = product.basePrice ?? product.price ?? 0;
        const disc = product.discountPercent ?? 0;
        const sp = product.price ?? calculateSellingPrice(base, disc);
        setMrp(String(base));
        setDiscount(String(disc));
        setSellingPrice(String(sp));
        setLastEdited('discount');
        setError('');
        setIsEditing(true);
    };

    const handleCancel = (e) => {
        if (e) e.stopPropagation();
        setError('');
        setIsEditing(false);
    };

    const handleMrpChange = (val) => {
        setMrp(val);
        setError('');
        const numMrp = Number(val);
        if (Number.isFinite(numMrp) && numMrp > 0) {
            if (lastEdited === 'sellingPrice') {
                const sp = Number(sellingPrice);
                if (Number.isFinite(sp) && sp >= 0 && sp <= numMrp) {
                    setDiscount(String(deriveDiscountFromSellingPrice(numMrp, sp)));
                }
            } else {
                setSellingPrice(String(calculateSellingPrice(numMrp, Number(discount) || 0)));
            }
        }
    };

    const handleDiscountChange = (val) => {
        setDiscount(val);
        setLastEdited('discount');
        setError('');
        const numMrp = Number(mrp);
        const numDisc = Number(val);
        if (Number.isFinite(numMrp) && numMrp > 0 && Number.isFinite(numDisc)) {
            setSellingPrice(String(calculateSellingPrice(numMrp, numDisc)));
        }
    };

    const handleSellingPriceChange = (val) => {
        setSellingPrice(val);
        setLastEdited('sellingPrice');
        setError('');
        const numMrp = Number(mrp);
        const numSp = Number(val);
        if (Number.isFinite(numMrp) && numMrp > 0 && Number.isFinite(numSp) && numSp >= 0 && numSp <= numMrp) {
            setDiscount(String(deriveDiscountFromSellingPrice(numMrp, numSp)));
        }
    };

    const handleSave = async (e) => {
        if (e) e.stopPropagation();
        if (saving) return;

        const validation = validateProductPricing({
            basePrice: mrp,
            discountPercent: discount,
            sellingPrice,
            mode: lastEdited,
            allowZeroPrice: false
        });
        if (!validation.isValid) {
            setError(validation.error);
            return;
        }

        setSaving(true);
        setError('');
        try {
            await onSavePrice(product, {
                basePrice: validation.basePrice,
                discountPercent: validation.discountPercent,
                price: validation.price,
                expectedUpdatedAt: product.updatedAt,
                expectedVersion: product.version
            });
            setIsEditing(false);
            setSavedFeedback(true);
            setTimeout(() => setSavedFeedback(false), 2500);
        } catch (err) {
            setError(err?.message || 'Failed to save price.');
        } finally {
            setSaving(false);
        }
    };

    const handleKeyDown = (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') {
            e.preventDefault();
            handleSave(e);
        } else if (e.key === 'Escape') {
            e.preventDefault();
            handleCancel(e);
        }
    };

    if (!isEditing) {
        const displayMrp = product.basePrice || product.price;
        const hasDiscount = Number(product.discountPercent) > 0;
        return (
            <div className="inline-price-view" onClick={(e) => e.stopPropagation()}>
                <div className="inline-price-summary">
                    <span className="inline-mrp">MRP: ₹{formatPriceDisplay(displayMrp)}</span>
                    {hasDiscount && (
                        <span className="badge">{formatDiscountDisplay(product.discountPercent)}% OFF</span>
                    )}
                    <span className="final-price">₹{formatPriceDisplay(product.price)}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.25rem' }}>
                    <button
                        type="button"
                        className="inline-edit-trigger"
                        onClick={openEditor}
                        aria-label={`Edit price for ${product.title}`}
                    >
                        Edit Price
                    </button>
                    {savedFeedback && (
                        <span style={{ color: '#15803d', fontSize: '0.75rem', fontWeight: 600 }}>Saved</span>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div
            className="inline-price-editor"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleKeyDown}
            role="group"
            aria-label={`Inline price editor for ${product.title}`}
        >
            <div className="inline-price-fields">
                <label className="inline-field">
                    <span>MRP (₹)</span>
                    <input
                        type="number"
                        min="1"
                        step="any"
                        value={mrp}
                        onChange={(e) => handleMrpChange(e.target.value)}
                        disabled={saving}
                        aria-label={`Base price MRP for ${product.title}`}
                    />
                </label>
                <label className="inline-field">
                    <span>Disc (%)</span>
                    <input
                        type="number"
                        min="0"
                        max="99.99"
                        step="any"
                        value={discount}
                        onChange={(e) => handleDiscountChange(e.target.value)}
                        disabled={saving}
                        aria-label={`Discount percentage for ${product.title}`}
                    />
                </label>
                <label className="inline-field">
                    <span>Selling (₹)</span>
                    <input
                        type="number"
                        min="1"
                        step="any"
                        value={sellingPrice}
                        onChange={(e) => handleSellingPriceChange(e.target.value)}
                        disabled={saving}
                        aria-label={`Selling price for ${product.title}`}
                    />
                </label>
            </div>

            {error && (
                <div className="inline-price-error" role="alert">
                    {error}
                </div>
            )}

            <div className="inline-price-actions">
                <button
                    type="button"
                    className="inline-save-btn"
                    onClick={handleSave}
                    disabled={saving}
                >
                    {saving ? 'Saving...' : 'Save'}
                </button>
                <button
                    type="button"
                    className="inline-cancel-btn"
                    onClick={handleCancel}
                    disabled={saving}
                >
                    Cancel
                </button>
            </div>
        </div>
    );
};

export default InlinePriceEditor;
