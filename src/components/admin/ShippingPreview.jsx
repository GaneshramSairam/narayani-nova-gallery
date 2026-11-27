import React, { useState, useMemo } from 'react';
import { INDIAN_STATES_AND_UTS, calculateDeliveryCharge } from '../../utils/deliveryUtils';

const ShippingPreview = ({ settings, isDirty }) => {
    const [stateName, setStateName] = useState('Tamil Nadu');
    const [sareeQty, setSareeQty] = useState(3);
    const [sareeSubtotal, setSareeSubtotal] = useState(3000);
    const [jewelsQty, setJewelsQty] = useState(0);
    const [jewelsSubtotal, setJewelsSubtotal] = useState(0);
    const [simulatedQuote, setSimulatedQuote] = useState('');

    const previewResult = useMemo(() => {
        const items = [];
        const sQty = Math.max(0, parseInt(sareeQty, 10) || 0);
        const jQty = Math.max(0, parseInt(jewelsQty, 10) || 0);
        if (sQty > 0) {
            items.push({
                id: 'preview-saree',
                title: 'Preview Saree',
                store: 'drapes',
                quantity: sQty,
                price: sQty > 0 ? (Number(sareeSubtotal) || 0) / sQty : 0
            });
        }
        if (jQty > 0) {
            items.push({
                id: 'preview-jewel',
                title: 'Preview Jewellery',
                store: 'jewels',
                quantity: jQty,
                price: jQty > 0 ? (Number(jewelsSubtotal) || 0) / jQty : 0
            });
        }
        const quoteObj = simulatedQuote !== '' && Number.isFinite(Number(simulatedQuote))
            ? { status: 'confirmed', amount: Math.max(0, Number(simulatedQuote)) }
            : null;
        const totalSub = (Number(sareeSubtotal) || 0) + (Number(jewelsSubtotal) || 0);
        return calculateDeliveryCharge(stateName, totalSub, settings, items, quoteObj);
    }, [stateName, sareeQty, sareeSubtotal, jewelsQty, jewelsSubtotal, simulatedQuote, settings]);

    return (
        <div className="account-card shipping-preview-card" aria-label="Interactive shipping calculation preview">
            <div className="sp-header">
                <h3>Interactive Shipping Preview</h3>
                <span className={`sp-status-pill ${isDirty ? 'unsaved' : 'saved'}`}>
                    {isDirty ? 'Unsaved preview' : 'Saved settings'}
                </span>
            </div>

            <div className="sp-controls-grid">
                <div className="form-group">
                    <label htmlFor="sp-state">Destination State / UT</label>
                    <select
                        id="sp-state"
                        value={stateName}
                        onChange={(e) => setStateName(e.target.value)}
                    >
                        {INDIAN_STATES_AND_UTS.map((st) => (
                            <option key={st} value={st}>{st}</option>
                        ))}
                    </select>
                </div>

                <div className="form-group">
                    <label htmlFor="sp-saree-qty">Saree Quantity</label>
                    <div className="sp-stepper">
                        <button
                            type="button"
                            aria-label="Decrease saree quantity"
                            onClick={() => setSareeQty((q) => Math.max(0, (parseInt(q, 10) || 0) - 1))}
                        >
                            −
                        </button>
                        <input
                            id="sp-saree-qty"
                            type="number"
                            min="0"
                            step="1"
                            value={sareeQty}
                            onChange={(e) => setSareeQty(Math.max(0, parseInt(e.target.value, 10) || 0))}
                        />
                        <button
                            type="button"
                            aria-label="Increase saree quantity"
                            onClick={() => setSareeQty((q) => (parseInt(q, 10) || 0) + 1)}
                        >
                            +
                        </button>
                    </div>
                </div>

                <div className="form-group">
                    <label htmlFor="sp-saree-sub">Saree Subtotal (₹)</label>
                    <input
                        id="sp-saree-sub"
                        type="number"
                        min="0"
                        value={sareeSubtotal}
                        onChange={(e) => setSareeSubtotal(Math.max(0, Number(e.target.value) || 0))}
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="sp-jewel-qty">Jewellery Qty (Mixed Cart)</label>
                    <input
                        id="sp-jewel-qty"
                        type="number"
                        min="0"
                        step="1"
                        value={jewelsQty}
                        onChange={(e) => setJewelsQty(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="sp-jewel-sub">Jewellery Subtotal (₹)</label>
                    <input
                        id="sp-jewel-sub"
                        type="number"
                        min="0"
                        value={jewelsSubtotal}
                        onChange={(e) => setJewelsSubtotal(Math.max(0, Number(e.target.value) || 0))}
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="sp-quote">Simulated Courier Quote (₹, optional)</label>
                    <input
                        id="sp-quote"
                        type="number"
                        min="0"
                        placeholder="Leave blank for pending"
                        value={simulatedQuote}
                        onChange={(e) => setSimulatedQuote(e.target.value)}
                    />
                </div>
            </div>

            <div className="sp-result-box">
                <div className="sp-result-row">
                    <span>Selected State:</span>
                    <strong>{previewResult.state}</strong>
                </div>
                <div className="sp-result-row">
                    <span>Policy Mode:</span>
                    <strong>{previewResult.policyMode === 'saree_tier' ? 'Saree Tier Policy' : 'Legacy Block Policy'}</strong>
                </div>
                {previewResult.matchedSlab && (
                    <div className="sp-result-row">
                        <span>Matched Slab:</span>
                        <strong>{previewResult.matchedSlab}</strong>
                    </div>
                )}
                {previewResult.fallbackUsed && (
                    <div className="sp-result-row">
                        <span>Fallback:</span>
                        <strong>{previewResult.fallbackUsed}</strong>
                    </div>
                )}
                <div className="sp-result-row">
                    <span>Arithmetic:</span>
                    <strong>{previewResult.arithmeticText}</strong>
                </div>
                {previewResult.reason && (
                    <div className="sp-result-row">
                        <span>Rule / Override:</span>
                        <strong>{previewResult.reason}</strong>
                    </div>
                )}
                <div className="sp-result-total">
                    <span>Final Shipping Charge:</span>
                    <strong>
                        {previewResult.isQuotePending
                            ? 'Courier charge pending confirmation'
                            : (previewResult.charge === 0 ? 'FREE (₹0)' : `₹${previewResult.charge}`)}
                    </strong>
                </div>
            </div>
        </div>
    );
};

export default ShippingPreview;
