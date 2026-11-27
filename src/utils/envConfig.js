// Environment isolation and production mutation guard.
// Ensures local dev and tests never silently fall back to production Firebase.

const PROD_PROJECT_ID = 'nova-gallery';
const PROD_DB_HOST = 'nova-gallery-default-rtdb';
const PROD_BUCKET = 'nova-gallery.firebasestorage.app';

export const getEnvVar = (key) => {
    try {
        if (typeof import.meta !== 'undefined' && import.meta.env && key in import.meta.env) {
            return import.meta.env[key];
        }
    } catch {
        // Ignore in non-Vite Node environments
    }
    const proc = typeof globalThis !== 'undefined' ? globalThis.process : undefined;
    if (proc && proc.env && key in proc.env) {
        return proc.env[key];
    }
    return undefined;
};

export const isDevRuntime = () => {
    try {
        if (typeof import.meta !== 'undefined' && import.meta.env) {
            return Boolean(import.meta.env.DEV);
        }
    } catch {
        // Ignore
    }
    const proc = typeof globalThis !== 'undefined' ? globalThis.process : undefined;
    return Boolean(proc && proc.env?.NODE_ENV !== 'production');
};

/**
 * Isolated local backend is active whenever:
 * - VITE_USE_LOCAL_BACKEND is 'true', OR
 * - We are in dev/test runtime and VITE_USE_LOCAL_BACKEND is not explicitly 'false'
 *   (so a missing dev setting never silently falls back to production).
 */
export const isLocalIsolatedMode = () => {
    const flag = getEnvVar('VITE_USE_LOCAL_BACKEND');
    if (flag === 'true') return true;
    if (flag === 'false') return false;
    return isDevRuntime();
};

export const isProductionFirebaseTarget = (config = {}) => {
    const projectId = String(config.projectId || '');
    const databaseURL = String(config.databaseURL || '');
    const storageBucket = String(config.storageBucket || '');
    return (
        projectId === PROD_PROJECT_ID ||
        databaseURL.includes(PROD_DB_HOST) ||
        storageBucket === PROD_BUCKET
    );
};

/**
 * Environment guard that refuses test/dev mutations when a production target is detected.
 */
export const assertMutationAllowed = ({ targetConfig = {}, operation = 'write' } = {}) => {
    if (isLocalIsolatedMode()) {
        return true;
    }
    const allowProd = getEnvVar('VITE_ALLOW_PROD_MUTATIONS') === 'true';
    if (isDevRuntime() && isProductionFirebaseTarget(targetConfig) && !allowProd) {
        throw new Error(
            `ENVIRONMENT_GUARD: Refused ${operation} against production Firebase (${targetConfig.projectId || PROD_PROJECT_ID}) from dev/test environment.`
        );
    }
    return true;
};

export const getEnvironmentLabel = () => {
    if (isLocalIsolatedMode()) {
        return 'LOCAL ISOLATED DEV';
    }
    return 'PRODUCTION';
};
