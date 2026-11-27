import React from 'react';
import { isLocalIsolatedMode } from '../utils/envConfig';

const DevModeBanner = () => {
    if (!isLocalIsolatedMode()) return null;

    return (
        <div
            role="status"
            aria-label="Local isolated development mode"
            style={{
                background: '#1f2937',
                color: '#fde68a',
                borderBottom: '1px solid #d97706',
                padding: '0.35rem 1rem',
                fontSize: '0.78rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.75rem',
                zIndex: 4000,
                position: 'relative',
                flexWrap: 'wrap'
            }}
        >
            <span>
                <strong>LOCAL ISOLATED DEV MODE</strong> — Synthetic data &amp; local storage active (Production Firebase protected)
            </span>
        </div>
    );
};

export default DevModeBanner;
