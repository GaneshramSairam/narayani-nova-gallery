import React, { useState, useEffect, useMemo } from 'react';
import {
    INDIAN_STATES_AND_UTS,
    INITIAL_DELIVERY_SETTINGS,
    INITIAL_SAREE_TIER_CONFIG,
    normalizeIndianState,
    validateDeliverySettings,
    getSareeTierLabels
} from '../../utils/deliveryUtils';
import ShippingPreview from './ShippingPreview';

const ShippingSettingsPanel = ({ deliverySettings, updateDeliverySettings }) => {
    const [localSettings, setLocalSettings] = useState(
        () => deliverySettings || INITIAL_DELIVERY_SETTINGS
    );
    const [baselineJson, setBaselineJson] = useState(
        () => JSON.stringify(deliverySettings || INITIAL_DELIVERY_SETTINGS)
    );
    const [deliverySearch, setDeliverySearch] = useState('');
    const [newStateSelect, setNewStateSelect] = useState('');
    const [newPerSareeRate, setNewPerSareeRate] = useState('50');
    const [newFlatTotal, setNewFlatTotal] = useState('120');
    const [ruleError, setRuleError] = useState('');

    const [saving, setSaving] = useState(false);
    const [savedMsg, setSavedMsg] = useState('');
    const [saveError, setSaveError] = useState('');

    const isDirty = useMemo(
        () => JSON.stringify(localSettings) !== baselineJson,
        [localSettings, baselineJson]
    );

    useEffect(() => {
        if (deliverySettings && !isDirty) {
            setLocalSettings(deliverySettings);
            setBaselineJson(JSON.stringify(deliverySettings));
        }
    }, [deliverySettings, isDirty]);

    const sareeTier = {
        ...INITIAL_SAREE_TIER_CONFIG,
        ...(localSettings?.sareeTierConfig || {})
    };
    const stateRules = sareeTier.stateRules || {};
    const { perSareeLabel, flatTotalLabel } = getSareeTierLabels(sareeTier.flatThreshold);
    const policyMode = localSettings?.shippingPolicyMode || 'legacy_block';

    const updateSareeTier = (patch) => {
        setSavedMsg('');
        setSaveError('');
        setLocalSettings((prev) => ({
            ...prev,
            sareeTierConfig: {
                ...INITIAL_SAREE_TIER_CONFIG,
                ...(prev?.sareeTierConfig || {}),
                ...patch
            }
        }));
    };

    const handleStateRuleChange = (stateKey, field, value) => {
        setSavedMsg('');
        setSaveError('');
        const current = stateRules[stateKey] || { isActive: true, perSareeRate: 0, flatTotal: 0 };
        updateSareeTier({
            stateRules: {
                ...stateRules,
                [stateKey]: {
                    ...current,
                    [field]: field === 'isActive' ? Boolean(value) : (value === '' ? '' : Number(value))
                }
            }
        });
    };

    const handleAddStateRule = () => {
        setRuleError('');
        const canonical = normalizeIndianState(newStateSelect);
        if (!canonical || !INDIAN_STATES_AND_UTS.includes(canonical)) {
            setRuleError('Select a valid canonical Indian State or Union Territory.');
            return;
        }
        const existingCanonical = Object.keys(stateRules).map((k) => normalizeIndianState(k));
        if (existingCanonical.includes(canonical)) {
            setRuleError(`A rule for "${canonical}" already exists.`);
            return;
        }
        const perRate = Number(newPerSareeRate);
        const flat = Number(newFlatTotal);
        if (!Number.isFinite(perRate) || perRate < 0 || !Number.isFinite(flat) || flat < 0) {
            setRuleError('Per-saree rate and flat total must be non-negative numbers.');
            return;
        }
        updateSareeTier({
            stateRules: {
                ...stateRules,
                [canonical]: { isActive: true, perSareeRate: perRate, flatTotal: flat }
            }
        });
        setNewStateSelect('');
    };

    const handleRemoveStateRule = (stateKey) => {
        const next = { ...stateRules };
        delete next[stateKey];
        updateSareeTier({ stateRules: next });
    };

    const handleDiscard = () => {
        const base = deliverySettings || INITIAL_DELIVERY_SETTINGS;
        setLocalSettings(base);
        setBaselineJson(JSON.stringify(base));
        setSaveError('');
        setSavedMsg('');
        setRuleError('');
    };

    const handleSave = async (e) => {
        e.preventDefault();
        if (saving) return;
        setSaveError('');
        setSavedMsg('');

        const validation = validateDeliverySettings(localSettings);
        if (!validation.isValid) {
            setSaveError(validation.error);
            return;
        }

        setSaving(true);
        try {
            const saved = await updateDeliverySettings(localSettings);
            setLocalSettings(saved);
            setBaselineJson(JSON.stringify(saved));
            setSavedMsg('Delivery settings saved and persisted successfully.');
            setTimeout(() => setSavedMsg(''), 4000);
        } catch (err) {
            setSaveError(err?.message || 'Failed to save delivery settings.');
        } finally {
            setSaving(false);
        }
    };

    const unconfiguredStates = INDIAN_STATES_AND_UTS.filter(
        (st) => !Object.keys(stateRules).some((k) => normalizeIndianState(k) === st)
    );

    return (
        <div className="delivery-section">
            <div className="section-header">
                <div>
                    <h2>Shipping &amp; Saree Delivery Administration</h2>
                    <p style={{ color: '#666', fontSize: '0.92rem', marginTop: '4px' }}>
                        Configure saree per-unit / flat-rate shipping rules, free-shipping thresholds, and state fallback behavior.
                    </p>
                </div>
                {isDirty && (
                    <span className="sp-status-pill unsaved">Unsaved changes</span>
                )}
            </div>

            <form onSubmit={handleSave}>
                {saveError && (
                    <div className="pw-banner pw-banner-error" role="alert">
                        {saveError}
                    </div>
                )}
                {savedMsg && (
                    <div className="pw-banner pw-banner-success" role="status">
                        {savedMsg}
                    </div>
                )}

                <div className="account-card" style={{ maxWidth: '920px', marginBottom: '1.5rem' }}>
                    <h3>Shipping Policy Mode &amp; Global Overrides</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
                        <div className="form-group">
                            <label htmlFor="ds-policy-mode">Active Saree Shipping Mode</label>
                            <select
                                id="ds-policy-mode"
                                value={policyMode}
                                onChange={(e) => {
                                    setSavedMsg('');
                                    setLocalSettings({ ...localSettings, shippingPolicyMode: e.target.value });
                                }}
                            >
                                <option value="saree_tier">Configurable Saree Tier (1 to N-1 per saree, N+ flat)</option>
                                <option value="legacy_block">Legacy State Base + Block Surcharge</option>
                            </select>
                            <span className="text-sm">Explicitly choose between the new saree tier policy and legacy block pricing.</span>
                        </div>

                        <div className="form-group">
                            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                                <input
                                    type="checkbox"
                                    checked={localSettings?.isEnabled !== false}
                                    onChange={(e) => setLocalSettings({ ...localSettings, isEnabled: e.target.checked })}
                                    style={{ width: '18px', height: '18px', margin: 0 }}
                                />
                                <span>Enable Delivery Charges Globally</span>
                            </label>
                            <span className="text-sm">When unchecked, all orders receive free delivery (₹0).</span>
                        </div>

                        <div className="form-group">
                            <label htmlFor="ds-jewels-free">Narayani Gallery Free Delivery (₹)</label>
                            <input
                                id="ds-jewels-free"
                                type="number"
                                min="0"
                                value={localSettings?.jewelsFreeDeliveryThreshold ?? 5000}
                                onChange={(e) => setLocalSettings({
                                    ...localSettings,
                                    jewelsFreeDeliveryThreshold: Math.max(0, parseFloat(e.target.value) || 0)
                                })}
                            />
                            <span className="text-sm">0 disables jewellery free-shipping threshold.</span>
                        </div>

                        <div className="form-group">
                            <label htmlFor="ds-drapes-free">Signature Sarees Free Delivery (₹)</label>
                            <input
                                id="ds-drapes-free"
                                type="number"
                                min="0"
                                value={localSettings?.drapesFreeDeliveryThreshold ?? 10000}
                                onChange={(e) => setLocalSettings({
                                    ...localSettings,
                                    drapesFreeDeliveryThreshold: Math.max(0, parseFloat(e.target.value) || 0)
                                })}
                            />
                            <span className="text-sm">0 disables saree free-shipping threshold.</span>
                        </div>
                    </div>
                </div>

                {/* Configurable Saree Tier Policy Card */}
                <div className="account-card" style={{ maxWidth: '920px', marginBottom: '1.5rem', borderTop: '4px solid #880e4f' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <h3 style={{ margin: 0 }}>Saree Tier Shipping Rules</h3>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontWeight: 600 }}>
                            <input
                                type="checkbox"
                                checked={sareeTier.isEnabled !== false}
                                onChange={(e) => updateSareeTier({ isEnabled: e.target.checked })}
                                style={{ width: '18px', height: '18px', margin: 0 }}
                            />
                            <span>Saree Tier Policy Active</span>
                        </label>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
                        <div className="form-group">
                            <label htmlFor="ds-flat-threshold">Flat-Rate Boundary (Minimum Sarees, ≥ 2)</label>
                            <input
                                id="ds-flat-threshold"
                                type="number"
                                min="2"
                                step="1"
                                value={sareeTier.flatThreshold ?? 4}
                                onChange={(e) => {
                                    const v = e.target.value === '' ? '' : parseInt(e.target.value, 10);
                                    updateSareeTier({ flatThreshold: v });
                                }}
                            />
                            <span className="text-sm">
                                Current slabs: <strong>{perSareeLabel}</strong> and <strong>{flatTotalLabel}</strong>.
                            </span>
                        </div>

                        <div className="form-group">
                            <label htmlFor="ds-inactive-fallback">Inactive / Unlisted State Behavior</label>
                            <select
                                id="ds-inactive-fallback"
                                value={sareeTier.inactiveFallback || 'courier_quote'}
                                onChange={(e) => updateSareeTier({ inactiveFallback: e.target.value })}
                            >
                                <option value="courier_quote">Require Actual Courier Quote (Pending Confirmation)</option>
                                <option value="default_rate">Fallback to Default State Rate (₹{localSettings?.defaultRate ?? 100})</option>
                            </select>
                            <span className="text-sm">Disabling a rule never silently grants free shipping.</span>
                        </div>
                    </div>

                    <div style={{ marginTop: '1rem', overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ background: '#1a0b0e', color: '#D4AF37' }}>
                                    <th style={{ padding: '0.65rem', textAlign: 'left' }}>State / UT</th>
                                    <th style={{ padding: '0.65rem', textAlign: 'left' }}>Active</th>
                                    <th style={{ padding: '0.65rem', textAlign: 'left' }}>{perSareeLabel} (₹)</th>
                                    <th style={{ padding: '0.65rem', textAlign: 'left' }}>{flatTotalLabel} (₹)</th>
                                    <th style={{ padding: '0.65rem', textAlign: 'left' }}>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {Object.entries(stateRules).map(([st, rule]) => (
                                    <tr key={st} style={{ borderBottom: '1px solid #eee' }}>
                                        <td style={{ padding: '0.6rem', fontWeight: 600 }}>{st}</td>
                                        <td style={{ padding: '0.6rem' }}>
                                            <input
                                                type="checkbox"
                                                aria-label={`Active status for ${st}`}
                                                checked={rule?.isActive !== false}
                                                onChange={(e) => handleStateRuleChange(st, 'isActive', e.target.checked)}
                                                style={{ width: '18px', height: '18px', margin: 0 }}
                                            />
                                        </td>
                                        <td style={{ padding: '0.6rem' }}>
                                            <input
                                                type="number"
                                                min="0"
                                                aria-label={`Per-saree rate for ${st}`}
                                                value={rule?.perSareeRate ?? ''}
                                                onChange={(e) => handleStateRuleChange(st, 'perSareeRate', e.target.value)}
                                                style={{ width: '110px', margin: 0, padding: '0.35rem 0.5rem' }}
                                            />
                                        </td>
                                        <td style={{ padding: '0.6rem' }}>
                                            <input
                                                type="number"
                                                min="0"
                                                aria-label={`Flat total for ${st}`}
                                                value={rule?.flatTotal ?? ''}
                                                onChange={(e) => handleStateRuleChange(st, 'flatTotal', e.target.value)}
                                                style={{ width: '110px', margin: 0, padding: '0.35rem 0.5rem' }}
                                            />
                                        </td>
                                        <td style={{ padding: '0.6rem' }}>
                                            <button
                                                type="button"
                                                className="delete-btn"
                                                onClick={() => handleRemoveStateRule(st)}
                                                aria-label={`Remove rule for ${st}`}
                                            >
                                                Remove
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="add-state-rule-bar">
                        <select
                            aria-label="Select state or union territory to add"
                            value={newStateSelect}
                            onChange={(e) => {
                                setNewStateSelect(e.target.value);
                                setRuleError('');
                            }}
                        >
                            <option value="">Add State / UT...</option>
                            {unconfiguredStates.map((st) => (
                                <option key={st} value={st}>{st}</option>
                            ))}
                        </select>
                        <input
                            type="number"
                            min="0"
                            placeholder="Per saree (₹)"
                            aria-label="New state per-saree rate"
                            value={newPerSareeRate}
                            onChange={(e) => setNewPerSareeRate(e.target.value)}
                        />
                        <input
                            type="number"
                            min="0"
                            placeholder="Flat total (₹)"
                            aria-label="New state flat total"
                            value={newFlatTotal}
                            onChange={(e) => setNewFlatTotal(e.target.value)}
                        />
                        <button type="button" className="secondary-btn" onClick={handleAddStateRule}>
                            Add State Rule
                        </button>
                    </div>
                    {ruleError && <p className="field-error" role="alert">{ruleError}</p>}
                </div>

                {/* Legacy / Jewellery Base Rates (collapsed/secondary) */}
                <details className="account-card" style={{ maxWidth: '920px', marginBottom: '1.5rem' }}>
                    <summary style={{ cursor: 'pointer', fontWeight: 700 }}>
                        Jewellery &amp; Legacy Base State Rates ({INDIAN_STATES_AND_UTS.length} States/UTs)
                    </summary>
                    <div style={{ marginTop: '1rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                            <div className="form-group" style={{ margin: 0 }}>
                                <label htmlFor="ds-default-rate">Default Unlisted Base Rate (₹)</label>
                                <input
                                    id="ds-default-rate"
                                    type="number"
                                    min="0"
                                    value={localSettings?.defaultRate ?? 100}
                                    onChange={(e) => setLocalSettings({
                                        ...localSettings,
                                        defaultRate: Math.max(0, parseFloat(e.target.value) || 0)
                                    })}
                                    style={{ width: '160px' }}
                                />
                            </div>
                            <input
                                type="text"
                                placeholder="Search state/UT..."
                                value={deliverySearch}
                                onChange={(e) => setDeliverySearch(e.target.value)}
                                style={{ maxWidth: '260px', margin: 0 }}
                            />
                        </div>
                        <div style={{ maxHeight: '320px', overflowY: 'auto', border: '1px solid #eee', borderRadius: '6px' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead style={{ position: 'sticky', top: 0, background: '#1a0b0e', color: '#D4AF37' }}>
                                    <tr>
                                        <th style={{ padding: '0.6rem', textAlign: 'left' }}>State / UT</th>
                                        <th style={{ padding: '0.6rem', textAlign: 'left' }}>Base Charge (₹)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {INDIAN_STATES_AND_UTS
                                        .filter((st) => !deliverySearch || st.toLowerCase().includes(deliverySearch.toLowerCase()))
                                        .map((st) => (
                                            <tr key={st} style={{ borderBottom: '1px solid #eee' }}>
                                                <td style={{ padding: '0.5rem 0.6rem' }}>{st}</td>
                                                <td style={{ padding: '0.5rem 0.6rem' }}>
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        value={localSettings?.stateRates?.[st] ?? ''}
                                                        placeholder={`Default (${localSettings?.defaultRate ?? 100})`}
                                                        onChange={(e) => {
                                                            const val = e.target.value;
                                                            setLocalSettings((prev) => ({
                                                                ...prev,
                                                                stateRates: {
                                                                    ...(prev?.stateRates || {}),
                                                                    [st]: val === '' ? '' : Math.max(0, parseFloat(val) || 0)
                                                                }
                                                            }));
                                                        }}
                                                        style={{ width: '130px', margin: 0, padding: '0.35rem 0.5rem' }}
                                                    />
                                                </td>
                                            </tr>
                                        ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </details>

                <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                    <button type="submit" className="save-btn" disabled={saving}>
                        {saving ? 'Saving...' : 'Save Delivery Settings'}
                    </button>
                    {isDirty && (
                        <button type="button" className="cancel-btn" onClick={handleDiscard} disabled={saving}>
                            Discard Changes
                        </button>
                    )}
                </div>
            </form>

            <ShippingPreview settings={localSettings} isDirty={isDirty} />
        </div>
    );
};

export default ShippingSettingsPanel;
