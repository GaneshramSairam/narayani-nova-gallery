import React from 'react';
import { STORES, STORE_CONFIG, resolveProductStore } from '../../utils/storeConstants';
import { PRODUCT_SORT_OPTIONS } from '../../utils/productUtils';
import InlinePriceEditor from './InlinePriceEditor';

const PAGE_SIZE = 25;

const ProductList = ({
    totalCatalogCount,
    filteredProducts,
    loading,
    error,
    onRetryLoad,
    search,
    onSearchChange,
    storeFilter,
    onStoreFilterChange,
    categoryFilter,
    onCategoryFilterChange,
    sortBy,
    onSortByChange,
    onClearFilters,
    categories,
    selectedProductId,
    justSavedId,
    isSelectedHiddenByFilter,
    onShowSelectedProduct,
    onSelectProduct,
    onInlineSavePrice,
    onDeleteProduct,
    page,
    onPageChange,
    listScrollRef
}) => {
    const availableCategories = categories.filter((c) => {
        if (storeFilter === 'all') return true;
        return (c.store || STORES.JEWELS) === storeFilter;
    });

    const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const startIdx = (safePage - 1) * PAGE_SIZE;
    const pageItems = filteredProducts.slice(startIdx, startIdx + PAGE_SIZE);

    const hasActiveFilters = Boolean(search.trim()) || storeFilter !== 'all' || categoryFilter !== 'All';

    return (
        <section className="pw-list-pane" aria-label="Product catalog list">
            <div className="pw-list-toolbar">
                <div className="pw-toolbar-row">
                    <div className="pw-search-wrap">
                        <label htmlFor="pw-search" className="sr-only">Search products by name or code</label>
                        <input
                            id="pw-search"
                            type="search"
                            value={search}
                            onChange={(e) => onSearchChange(e.target.value)}
                            placeholder="Search by product name or code..."
                            className="pw-search-input"
                        />
                    </div>

                    <div className="pw-filter-group">
                        <label htmlFor="pw-store-filter" className="sr-only">Filter by store</label>
                        <select
                            id="pw-store-filter"
                            value={storeFilter}
                            onChange={(e) => onStoreFilterChange(e.target.value)}
                        >
                            <option value="all">All stores</option>
                            <option value={STORES.JEWELS}>{STORE_CONFIG.jewels.name}</option>
                            <option value={STORES.DRAPES}>{STORE_CONFIG.drapes.name}</option>
                        </select>

                        <label htmlFor="pw-cat-filter" className="sr-only">Filter by category</label>
                        <select
                            id="pw-cat-filter"
                            value={categoryFilter}
                            onChange={(e) => onCategoryFilterChange(e.target.value)}
                        >
                            <option value="All">All categories</option>
                            <option value="New Arrivals">New Arrivals</option>
                            {availableCategories.map((c) => (
                                <option key={c.id} value={c.name}>{c.name}</option>
                            ))}
                        </select>

                        <label htmlFor="pw-sort-by" className="sr-only">Sort products</label>
                        <select
                            id="pw-sort-by"
                            value={sortBy}
                            onChange={(e) => onSortByChange(e.target.value)}
                        >
                            {PRODUCT_SORT_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="pw-toolbar-meta">
                    <span>
                        Showing <strong>{filteredProducts.length}</strong> of <strong>{totalCatalogCount}</strong> products
                    </span>
                    {hasActiveFilters && (
                        <button type="button" className="pw-link-btn" onClick={onClearFilters}>
                            Clear filters
                        </button>
                    )}
                </div>
            </div>

            {isSelectedHiddenByFilter && (
                <div className="pw-banner pw-banner-info" role="status">
                    <span>
                        The currently selected product does not match your active search or filters, so it is hidden from this list.
                    </span>
                    <button type="button" className="pw-link-btn" onClick={onShowSelectedProduct}>
                        Show Product
                    </button>
                </div>
            )}

            <div className="pw-list-scroll" ref={listScrollRef}>
                {loading ? (
                    <div className="pw-state-box" role="status">
                        <p>Loading product catalog...</p>
                    </div>
                ) : error ? (
                    <div className="pw-state-box pw-state-error" role="alert">
                        <p>
                            {error.code === 'PERMISSION_DENIED'
                                ? 'Permission denied while loading products. Check your admin credentials or database rules.'
                                : `Could not load products: ${error.message}`}
                        </p>
                        <button type="button" className="secondary-btn" onClick={onRetryLoad}>
                            Retry
                        </button>
                    </div>
                ) : totalCatalogCount === 0 ? (
                    <div className="pw-state-box">
                        <p>No products in catalog yet. Use the editor to add your first product.</p>
                    </div>
                ) : filteredProducts.length === 0 ? (
                    <div className="pw-state-box">
                        <p>No products match your current search or filters.</p>
                        {hasActiveFilters && (
                            <button type="button" className="secondary-btn" onClick={onClearFilters}>
                                Clear Filters
                            </button>
                        )}
                    </div>
                ) : (
                    <table className="pw-table">
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>Store / Category</th>
                                <th>Pricing</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {pageItems.map((p) => {
                                const isSelected = p.id === selectedProductId;
                                const isJustSaved = p.id === justSavedId;
                                const storeKey = p.store || resolveProductStore(p);
                                return (
                                    <tr
                                        key={p.id}
                                        className={`pw-row ${isSelected ? 'is-selected' : ''} ${isJustSaved ? 'is-just-saved' : ''}`}
                                        onClick={() => onSelectProduct(p)}
                                        tabIndex={0}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && e.target === e.currentTarget) {
                                                onSelectProduct(p);
                                            }
                                        }}
                                        aria-selected={isSelected}
                                    >
                                        <td>
                                            <div className="pw-cell-product">
                                                <img
                                                    src={p.imageUrl || (p.images && p.images[0]) || ''}
                                                    alt={p.title}
                                                    className="table-img"
                                                    loading="lazy"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onSelectProduct(p);
                                                    }}
                                                />
                                                <div className="pw-product-text">
                                                    <div className="pw-product-title">
                                                        {p.title}
                                                        {p.isNewArrival && (
                                                            <span className="badge pw-new-badge">NEW</span>
                                                        )}
                                                    </div>
                                                    {p.artist && (
                                                        <div className="pw-product-code">Code: {p.artist}</div>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <div className="pw-store-label">{STORE_CONFIG[storeKey]?.name || storeKey}</div>
                                            <div className="pw-cat-label">{p.category || '-'}</div>
                                        </td>
                                        <td>
                                            <InlinePriceEditor
                                                product={p}
                                                onSavePrice={onInlineSavePrice}
                                            />
                                        </td>
                                        <td>
                                            <div className="pw-row-actions">
                                                <button
                                                    type="button"
                                                    className="edit-btn"
                                                    aria-label={`Edit ${p.title}`}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onSelectProduct(p);
                                                    }}
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    className="delete-btn"
                                                    aria-label={`Delete ${p.title}`}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onDeleteProduct(p);
                                                    }}
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>

            {filteredProducts.length > PAGE_SIZE && (
                <div className="pw-pagination">
                    <button
                        type="button"
                        className="secondary-btn"
                        disabled={safePage <= 1}
                        onClick={() => onPageChange(safePage - 1)}
                    >
                        Previous
                    </button>
                    <span>
                        Page <strong>{safePage}</strong> of <strong>{totalPages}</strong>
                    </span>
                    <button
                        type="button"
                        className="secondary-btn"
                        disabled={safePage >= totalPages}
                        onClick={() => onPageChange(safePage + 1)}
                    >
                        Next
                    </button>
                </div>
            )}
        </section>
    );
};

export default ProductList;
