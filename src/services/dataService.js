// Data & Storage service layer.
// Routes all reads/writes to the isolated local backend in dev/test mode,
// or to Firebase RTDB/Storage in authorized production mode with environment guards.

import {
    ref as fbRef,
    onValue as fbOnValue,
    set as fbSet,
    push as fbPush,
    remove as fbRemove,
    update as fbUpdate,
    get as fbGet
} from 'firebase/database';
import {
    ref as fbStorageRef,
    uploadBytes as fbUploadBytes,
    getDownloadURL as fbGetDownloadURL
} from 'firebase/storage';
import { db, storage, firebaseConfig } from '../firebase.js';
import { isLocalIsolatedMode, assertMutationAllowed } from '../utils/envConfig.js';
import {
    localRef,
    localOnValue,
    localSet,
    localPush,
    localRemove,
    localUpdate,
    localGet,
    localUploadImage
} from './localDevBackend.js';

export const dbRef = (path = '') => {
    if (isLocalIsolatedMode()) {
        return localRef(path);
    }
    return fbRef(db, path);
};

export const dbOnValue = (refObj, callback, errorCallback) => {
    if (isLocalIsolatedMode() || refObj?._isLocalRef) {
        return localOnValue(refObj, callback);
    }
    return fbOnValue(refObj, callback, errorCallback);
};

export const dbGet = async (refObj) => {
    if (isLocalIsolatedMode() || refObj?._isLocalRef) {
        return localGet(refObj);
    }
    return fbGet(refObj);
};

export const dbPush = (refObj) => {
    if (isLocalIsolatedMode() || refObj?._isLocalRef) {
        return localPush(refObj);
    }
    assertMutationAllowed({ targetConfig: firebaseConfig, operation: 'push' });
    return fbPush(refObj);
};

export const dbSet = async (refObj, value) => {
    if (isLocalIsolatedMode() || refObj?._isLocalRef) {
        return localSet(refObj, value);
    }
    assertMutationAllowed({ targetConfig: firebaseConfig, operation: 'set' });
    return fbSet(refObj, value);
};

export const dbUpdate = async (refObj, updates) => {
    if (isLocalIsolatedMode() || refObj?._isLocalRef) {
        return localUpdate(refObj, updates);
    }
    assertMutationAllowed({ targetConfig: firebaseConfig, operation: 'update' });
    return fbUpdate(refObj, updates);
};

export const dbRemove = async (refObj) => {
    if (isLocalIsolatedMode() || refObj?._isLocalRef) {
        return localRemove(refObj);
    }
    assertMutationAllowed({ targetConfig: firebaseConfig, operation: 'remove' });
    return fbRemove(refObj);
};

export const uploadProductImage = async (file, index = 0) => {
    if (isLocalIsolatedMode()) {
        return localUploadImage(file, index);
    }
    assertMutationAllowed({ targetConfig: firebaseConfig, operation: 'storage-upload' });
    const fileRef = fbStorageRef(
        storage,
        `products/${Date.now()}-${Math.random().toString(36).slice(2, 11)}.jpg`
    );
    await fbUploadBytes(fileRef, file);
    return fbGetDownloadURL(fileRef);
};
