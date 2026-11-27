import React, { useState } from 'react';
import { compressImage } from '../../utils/compressImage';
import { uploadProductImage } from '../../services/dataService';

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

const convertGoogleDriveUrl = (url) => {
    if (url.includes('drive.google.com')) {
        try {
            const idMatch = url.match(/[-\w]{25,}/);
            if (idMatch) {
                return `https://lh3.googleusercontent.com/d/${idMatch[0]}=w1000`;
            }
        } catch {
            return url;
        }
    }
    return url;
};

const ProductImageManager = ({
    images = [],
    primaryImage = '',
    onChangeImages,
    disabled = false
}) => {
    const [urlInput, setUrlInput] = useState('');
    const [urlError, setUrlError] = useState('');
    const [fileQueue, setFileQueue] = useState([]); // { id, name, file, status: 'pending'|'uploading'|'done'|'failed', error }
    const [uploading, setUploading] = useState(false);

    const effectivePrimary = primaryImage && images.includes(primaryImage)
        ? primaryImage
        : (images[0] || '');

    const processUploadBatch = async (itemsToUpload) => {
        if (itemsToUpload.length === 0) return;
        setUploading(true);
        const newUrls = [];

        for (let i = 0; i < itemsToUpload.length; i++) {
            const item = itemsToUpload[i];
            setFileQueue((prev) =>
                prev.map((q) => (q.id === item.id ? { ...q, status: 'uploading', error: '' } : q))
            );

            try {
                let fileToUpload = item.file;
                if (item.file.type.startsWith('image/') && item.file.size > 500 * 1024) {
                    try {
                        const compressed = await Promise.race([
                            compressImage(item.file),
                            new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 3000))
                        ]);
                        fileToUpload = new File(
                            [compressed],
                            item.file.name.replace(/\.[^/.]+$/, '') + '.jpg',
                            { type: 'image/jpeg' }
                        );
                    } catch {
                        // Fall back to original file
                    }
                }

                const url = await uploadProductImage(fileToUpload, i);
                newUrls.push(url);
                setFileQueue((prev) =>
                    prev.map((q) => (q.id === item.id ? { ...q, status: 'done', error: '' } : q))
                );
            } catch (err) {
                setFileQueue((prev) =>
                    prev.map((q) =>
                        q.id === item.id
                            ? { ...q, status: 'failed', error: err?.message || 'Upload failed' }
                            : q
                    )
                );
            }
        }

        if (newUrls.length > 0) {
            const merged = [...images, ...newUrls];
            onChangeImages(merged, effectivePrimary || merged[0] || '');
        }
        setUploading(false);
    };

    const handleFileSelect = async (e) => {
        const files = Array.from(e.target.files || []);
        e.target.value = '';
        if (files.length === 0) return;

        const batch = files.map((file, idx) => {
            const id = `${Date.now()}-${idx}-${file.name}`;
            if (!file.type.startsWith('image/')) {
                return { id, name: file.name, file, status: 'failed', error: 'Not a valid image file.' };
            }
            if (file.size > MAX_FILE_SIZE_BYTES) {
                return { id, name: file.name, file, status: 'failed', error: 'Exceeds 15 MB size limit.' };
            }
            return { id, name: file.name, file, status: 'pending', error: '' };
        });

        setFileQueue(batch);
        const validItems = batch.filter((b) => b.status === 'pending');
        if (validItems.length > 0) {
            await processUploadBatch(validItems);
        }
    };

    const handleRetryFailed = async () => {
        const failedRetryable = fileQueue.filter(
            (q) => q.status === 'failed' && q.file.type.startsWith('image/') && q.file.size <= MAX_FILE_SIZE_BYTES
        );
        if (failedRetryable.length === 0) return;
        await processUploadBatch(failedRetryable);
    };

    const handleAddUrls = () => {
        setUrlError('');
        const raw = urlInput.trim();
        if (!raw) return;
        const lines = raw.split(/[\n,]+/).map((u) => u.trim()).filter(Boolean);
        const invalid = lines.find((u) => !/^https?:\/\//i.test(u) && !u.startsWith('data:image/'));
        if (invalid) {
            setUrlError(`Invalid image URL: "${invalid}". Must start with http:// or https://`);
            return;
        }
        const processed = lines.map(convertGoogleDriveUrl);
        const merged = [...images, ...processed];
        onChangeImages(merged, effectivePrimary || merged[0] || '');
        setUrlInput('');
    };

    const handleSetPrimary = (imgUrl) => {
        // Move selected primary to index 0 so storefront cards and legacy consumers also see it first
        const reordered = [imgUrl, ...images.filter((u) => u !== imgUrl)];
        onChangeImages(reordered, imgUrl);
    };

    const handleRemoveImage = (index) => {
        const nextImages = images.filter((_, idx) => idx !== index);
        const nextPrimary = nextImages.includes(effectivePrimary) ? effectivePrimary : (nextImages[0] || '');
        onChangeImages(nextImages, nextPrimary);
    };

    const hasRetryableFailures = fileQueue.some(
        (q) => q.status === 'failed' && q.file.type.startsWith('image/') && q.file.size <= MAX_FILE_SIZE_BYTES
    );

    return (
        <div className="image-manager">
            <div className="url-input-box">
                <label htmlFor="productImageUrlInput">Add Images via URL (one per line, Google Drive supported)</label>
                <div className="url-input-row">
                    <textarea
                        id="productImageUrlInput"
                        rows="2"
                        placeholder="https://example.com/photo.jpg"
                        value={urlInput}
                        onChange={(e) => {
                            setUrlInput(e.target.value);
                            setUrlError('');
                        }}
                        disabled={disabled}
                    />
                    <button
                        type="button"
                        className="secondary-btn"
                        onClick={handleAddUrls}
                        disabled={disabled || !urlInput.trim()}
                    >
                        Add URLs
                    </button>
                </div>
                {urlError && <p className="field-error" role="alert">{urlError}</p>}
            </div>

            <div className="file-upload-box">
                <label htmlFor="productFileInput">Upload Image Files (multiple allowed)</label>
                <input
                    id="productFileInput"
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileSelect}
                    disabled={disabled || uploading}
                />
                {fileQueue.length > 0 && (
                    <div className="upload-queue" aria-live="polite">
                        {fileQueue.map((q) => (
                            <div key={q.id} className={`queue-item status-${q.status}`}>
                                <span className="queue-name">{q.name}</span>
                                <span className="queue-status">
                                    {q.status === 'uploading' && 'Uploading...'}
                                    {q.status === 'pending' && 'Queued'}
                                    {q.status === 'done' && 'Uploaded'}
                                    {q.status === 'failed' && `Failed: ${q.error}`}
                                </span>
                            </div>
                        ))}
                        {hasRetryableFailures && !uploading && (
                            <button
                                type="button"
                                className="retry-btn"
                                onClick={handleRetryFailed}
                            >
                                Retry Failed Uploads
                            </button>
                        )}
                    </div>
                )}
            </div>

            {images.length > 0 && (
                <div className="image-previews-grid">
                    {images.map((img, index) => {
                        const isPrimary = img === effectivePrimary;
                        return (
                            <div key={`${img.slice(0, 32)}-${index}`} className={`preview-card ${isPrimary ? 'is-primary' : ''}`}>
                                <img src={img} alt={`Product preview ${index + 1}`} className="img-preview-thumb" />
                                <div className="preview-card-actions">
                                    <button
                                        type="button"
                                        className={`primary-badge-btn ${isPrimary ? 'active' : ''}`}
                                        onClick={() => handleSetPrimary(img)}
                                        aria-label={`Set image ${index + 1} as primary`}
                                    >
                                        {isPrimary ? 'Primary' : 'Set Primary'}
                                    </button>
                                    <button
                                        type="button"
                                        className="remove-img-btn"
                                        onClick={() => handleRemoveImage(index)}
                                        aria-label={`Remove image ${index + 1}`}
                                    >
                                        ×
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default ProductImageManager;
