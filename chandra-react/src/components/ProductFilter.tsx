import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { runtimeConfig } from '../config/runtime';
import {
  getStylesMap,
  isProductMatchingStyle,
  getDeletedStyleNamesSet,
  getMetalsMap,
  isProductMatchingMetal,
  getDeletedMetalNamesSet,
} from '../utils/productResolver';

export interface ActiveFiltersState {
  productTypes: string[];
  featured: string[];
  styles: string[];
  metals: string[];
}

interface ProductFilterProps {
  showMobileFilters: boolean;
  products: any[];
  onClose: () => void;
  onFiltersChanged: (filters: ActiveFiltersState) => void;
}

const getProductFeaturedList = (product: any): string[] => {
  const tags: any[] = [];
  if (product.featured) {
    if (Array.isArray(product.featured)) tags.push(...product.featured);
    else if (typeof product.featured === 'string') {
      try {
        const parsed = JSON.parse(product.featured);
        if (Array.isArray(parsed)) tags.push(...parsed);
        else tags.push(product.featured);
      } catch {
        tags.push(product.featured);
      }
    }
  }
  if (product.product_details) {
    let details = product.product_details;
    if (typeof details === 'string') {
      try { details = JSON.parse(details); } catch {}
    }
    if (details?.featured) {
      if (Array.isArray(details.featured)) tags.push(...details.featured);
      else tags.push(details.featured);
    }
  }
  if (product.badge) tags.push(product.badge);
  return tags.filter(Boolean).map((t) => String(t).toLowerCase().trim());
};

const ProductFilter: React.FC<ProductFilterProps> = ({
  showMobileFilters,
  products,
  onClose,
  onFiltersChanged,
}) => {
  const { category: routeSlugParam } = useParams();
  const [searchParams] = useSearchParams();

  const backendBase = runtimeConfig.backendBase.endsWith('/')
    ? runtimeConfig.backendBase
    : `${runtimeConfig.backendBase}/`;

  const [productTypes, setProductTypes] = useState<any[]>([]);
  const [featuredOptions, setFeaturedOptions] = useState<any[]>([]);
  const [categorySubSections, setCategorySubSections] = useState<any[]>([]);
  const [dbStyles, setDbStyles] = useState<any[]>([]);
  const [dbMetals, setDbMetals] = useState<any[]>([]);

  const [selectedProductTypes, setSelectedProductTypes] = useState<any[]>([]);
  const [selectedFeatured, setSelectedFeatured] = useState<any[]>([]);
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const [selectedMetals, setSelectedMetals] = useState<string[]>([]);

  const [showAllProductTypes, setShowAllProductTypes] = useState(false);
  const [showAllStyles, setShowAllStyles] = useState(false);
  const [showAllMetals, setShowAllMetals] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch(`${backendBase}products/counts`).then((r) => r.json()).catch(() => null),
      fetch(`${backendBase}categories/`).then((r) => r.json()).catch(() => null),
      fetch(`${backendBase}feature-options`).then((r) => r.json()).catch(() => null),
      getStylesMap(),
      getMetalsMap(),
    ]).then(([countsRes, catsRes, featRes, stylesRes, metalsRes]) => {
      if (countsRes?.success && countsRes.data?.categories) {
        setProductTypes(
          countsRes.data.categories.map((cat: any) => ({
            id: cat.id,
            label: cat.name,
            category: cat.name,
            slug: cat.slug,
            count: cat.count,
          }))
        );
      }
      if (catsRes?.success && Array.isArray(catsRes.data)) {
        setCategorySubSections(catsRes.data);
      }
      if (featRes?.success && Array.isArray(featRes.data)) {
        setFeaturedOptions(featRes.data.map((opt: any) => ({ id: opt.id, label: opt.title })));
      }
      if (stylesRes?.activeStylesCache) setDbStyles(stylesRes.activeStylesCache);
      if (metalsRes?.activeMetalsCache) setDbMetals(metalsRes.activeMetalsCache);
    });
  }, [backendBase]);

  // Sync URL params into filter selections
  useEffect(() => {
    const qFeatured = searchParams.get('featured');
    const qStyle = searchParams.get('style');
    const qMetal = searchParams.get('metal');

    if (routeSlugParam && routeSlugParam !== 'all' && productTypes.length > 0) {
      const match = productTypes.find(
        (t) =>
          (t.slug || '').toLowerCase() === routeSlugParam.toLowerCase() ||
          (t.slug || '').toLowerCase().replace(/\s+/g, '-') === routeSlugParam.toLowerCase()
      );
      if (match) setSelectedProductTypes([match.id]);
    } else if (!routeSlugParam || routeSlugParam === 'all') {
      setSelectedProductTypes([]);
    }

    if (qFeatured && featuredOptions.length > 0) {
      const f = featuredOptions.find((opt) => opt.label === qFeatured);
      if (f) setSelectedFeatured([f.id]);
    } else if (!qFeatured) {
      setSelectedFeatured([]);
    }

    setSelectedStyles(qStyle ? [qStyle] : []);
    setSelectedMetals(qMetal ? [qMetal] : []);
  }, [routeSlugParam, searchParams, productTypes, featuredOptions]);

  useEffect(() => {
    const selectedCategories = selectedProductTypes
      .map((id) => {
        const type = productTypes.find((t) => t.id === id);
        return type?.category || type?.label || '';
      })
      .filter(Boolean);

    const selectedFeatures = selectedFeatured
      .map((id) => featuredOptions.find((f) => f.id === id)?.label || '')
      .filter(Boolean);

    onFiltersChanged({
      productTypes: selectedCategories,
      featured: selectedFeatures,
      styles: selectedStyles,
      metals: selectedMetals,
    });
  }, [selectedProductTypes, selectedFeatured, selectedStyles, selectedMetals]);

  const getFeaturedCount = (label: string, id: any) => {
    if (!products?.length) return 0;
    const lower = label.toLowerCase().trim();
    const clean = lower.replace(/[-\s_]+/g, '');
    return products.filter((p) => {
      if (clean.includes('bestseller') && (String(p.badge || '').toUpperCase() === 'BESTSELLER' || p.bestseller || p.is_bestseller)) return true;
      if ((clean.includes('new') || clean.includes('arrival')) && (String(p.badge || '').toUpperCase() === 'NEW' || p.isNew || p.is_new)) return true;
      if (clean.includes('trending') && (String(p.badge || '').toUpperCase() === 'TRENDING' || p.is_trending || p.trending)) return true;
      const tags = getProductFeaturedList(p);
      return tags.some((tag) => tag === label || (id && tag === String(id)) || tag.replace(/[-\s_]+/g, '').includes(clean));
    }).length;
  };

  const availableStyles = useMemo(() => {
    const stylesMap = new Map<string, number>();
    const routeSlug = (routeSlugParam || '').toLowerCase();
    let relevant = categorySubSections;
    if (selectedProductTypes.length > 0) {
      const labels = selectedProductTypes.map((id) => (productTypes.find((t) => t.id === id)?.label || '').toLowerCase());
      relevant = relevant.filter((c) => labels.includes((c.title || c.name || '').toLowerCase()));
    } else if (routeSlug && routeSlug !== 'all') {
      relevant = relevant.filter((c) => (c.slug || '').toLowerCase() === routeSlug);
    }

    const relIds = new Set(relevant.map((c) => String(c.id)));
    const deleted = getDeletedStyleNamesSet();
    const addCandidate = (name?: string) => {
      if (!name) return;
      const trimmed = name.trim();
      if (!trimmed || /^\d+$/.test(trimmed) || deleted.has(trimmed.toLowerCase())) return;
      if (!stylesMap.has(trimmed)) stylesMap.set(trimmed, 0);
    };

    relevant.forEach((cat) => {
      const sub = cat.subSections?.['By Style'] || cat.subSections?.['by style'] || [];
      if (Array.isArray(sub)) sub.forEach(addCandidate);
    });
    dbStyles.forEach((s) => {
      if (relIds.size > 0 && s.category_id != null && !relIds.has(String(s.category_id))) return;
      addCandidate(s.name || s.title);
    });

    let prods = (products || []).filter((p) => !p.is_deleted && p.status !== 'deleted');
    if (selectedMetals.length > 0) {
      prods = prods.filter((p) => selectedMetals.some((m) => isProductMatchingMetal(p, m)));
    }

    const res: { label: string; count: number }[] = [];
    stylesMap.forEach((_, styleName) => {
      res.push({ label: styleName, count: prods.filter((p) => isProductMatchingStyle(p, styleName)).length });
    });
    return res.sort((a, b) => b.count - a.count);
  }, [categorySubSections, dbStyles, products, routeSlugParam, selectedProductTypes, selectedMetals, productTypes]);

  const availableMetals = useMemo(() => {
    const metalsMap = new Map<string, number>();
    const routeSlug = (routeSlugParam || '').toLowerCase();
    let relevant = categorySubSections;
    if (selectedProductTypes.length > 0) {
      const labels = selectedProductTypes.map((id) => (productTypes.find((t) => t.id === id)?.label || '').toLowerCase());
      relevant = relevant.filter((c) => labels.includes((c.title || c.name || '').toLowerCase()));
    } else if (routeSlug && routeSlug !== 'all') {
      relevant = relevant.filter((c) => (c.slug || '').toLowerCase() === routeSlug);
    }

    const relIds = new Set(relevant.map((c) => String(c.id)));
    const deleted = getDeletedMetalNamesSet();
    const addCandidate = (name?: string) => {
      if (!name) return;
      const trimmed = name.trim();
      if (!trimmed || /^\d+$/.test(trimmed) || deleted.has(trimmed.toLowerCase())) return;
      if (!metalsMap.has(trimmed)) metalsMap.set(trimmed, 0);
    };

    relevant.forEach((cat) => {
      const sub = cat.subSections?.['By Metal & Stone'] || cat.subSections?.['by metal & stone'] || [];
      if (Array.isArray(sub)) sub.forEach(addCandidate);
    });
    dbMetals.forEach((m) => {
      if (relIds.size > 0 && m.category_id != null && !relIds.has(String(m.category_id))) return;
      addCandidate(m.name || m.title || m.option_name);
    });

    if (metalsMap.size === 0) {
      ['18K Yellow Gold', '14K Yellow Gold', 'White Gold', 'Rose Gold', 'Platinum', 'Diamond'].forEach(addCandidate);
    }

    let prods = (products || []).filter((p) => !p.is_deleted && p.status !== 'deleted');
    if (selectedStyles.length > 0) {
      prods = prods.filter((p) => selectedStyles.some((s) => isProductMatchingStyle(p, s)));
    }

    const res: { label: string; count: number }[] = [];
    metalsMap.forEach((_, metalName) => {
      res.push({ label: metalName, count: prods.filter((p) => isProductMatchingMetal(p, metalName)).length });
    });
    return res.sort((a, b) => b.count - a.count);
  }, [categorySubSections, dbMetals, products, routeSlugParam, selectedProductTypes, selectedStyles, productTypes]);

  const activeFiltersCount =
    selectedProductTypes.length + selectedFeatured.length + selectedStyles.length + selectedMetals.length;

  const clearAllFilters = () => {
    setSelectedProductTypes([]);
    setSelectedFeatured([]);
    setSelectedStyles([]);
    setSelectedMetals([]);
  };

  const toggleVal = <T,>(arr: T[], val: T, setter: React.Dispatch<React.SetStateAction<T[]>>) => {
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const displayedTypes = showAllProductTypes ? productTypes : productTypes.slice(0, 5);
  const displayedStyles = showAllStyles ? availableStyles : availableStyles.slice(0, 5);
  const displayedMetals = showAllMetals ? availableMetals : availableMetals.slice(0, 5);

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden lg:block sticky top-24 max-h-[calc(100vh-120px)] overflow-y-auto pr-4">
        <div className="space-y-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              FILTERS
              {activeFiltersCount > 0 && (
                <span className="text-xs bg-green-600 text-white px-2 py-1 rounded-full">
                  {activeFiltersCount}
                </span>
              )}
            </h3>
            {activeFiltersCount > 0 && (
              <button type="button" onClick={clearAllFilters} className="text-sm font-medium text-green-600 hover:text-green-700">
                CLEAR ALL
              </button>
            )}
          </div>

          {/* Product Type */}
          <div className="border-b border-gray-200 pb-6">
            <h4 className="font-semibold text-gray-900 mb-4">Product Type</h4>
            <div className="space-y-3">
              {displayedTypes.map((type) => (
                <label key={type.id} className="flex items-center gap-3 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={selectedProductTypes.includes(type.id)}
                    onChange={() => toggleVal(selectedProductTypes, type.id, setSelectedProductTypes)}
                    className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                  />
                  <span className="text-sm text-gray-700 group-hover:text-green-600 flex-1">
                    {type.label} <span className="text-gray-500">({type.count})</span>
                  </span>
                </label>
              ))}
              {productTypes.length > 5 && (
                <button
                  type="button"
                  onClick={() => setShowAllProductTypes((p) => !p)}
                  className="text-sm font-medium text-green-600 hover:text-green-700 pt-2"
                >
                  {showAllProductTypes ? 'Show Less' : `Show More (${productTypes.length - 5})`}
                </button>
              )}
            </div>
          </div>

          {/* FEATURED */}
          {featuredOptions.length > 0 && (
            <div className="border-b border-gray-200 pb-6">
              <h4 className="font-semibold text-gray-900 mb-4">FEATURED</h4>
              <div className="space-y-3">
                {featuredOptions.map((feat) => (
                  <label key={feat.id} className="flex items-center gap-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={selectedFeatured.includes(feat.id)}
                      onChange={() => toggleVal(selectedFeatured, feat.id, setSelectedFeatured)}
                      className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                    />
                    <span className="text-sm text-gray-700 group-hover:text-gray-900">
                      {feat.label} <span className="text-gray-500">({getFeaturedCount(feat.label, feat.id)})</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* BY STYLE */}
          {availableStyles.length > 0 && (
            <div className="border-b border-gray-200 pb-6">
              <h4 className="font-semibold text-gray-900 mb-4 uppercase tracking-wide text-xs">BY STYLE</h4>
              <div className="space-y-3">
                {displayedStyles.map((style) => (
                  <label key={style.label} className="flex items-center gap-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={selectedStyles.includes(style.label)}
                      onChange={() => toggleVal(selectedStyles, style.label, setSelectedStyles)}
                      className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                    />
                    <span className="text-sm text-gray-700 group-hover:text-green-600 flex-1">
                      {style.label} <span className="text-gray-500">({style.count})</span>
                    </span>
                  </label>
                ))}
                {availableStyles.length > 5 && (
                  <button
                    type="button"
                    onClick={() => setShowAllStyles((p) => !p)}
                    className="text-sm font-medium text-green-600 hover:text-green-700 pt-2"
                  >
                    {showAllStyles ? 'Show Less' : `Show More (${availableStyles.length - 5})`}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* BY METAL & STONE */}
          {availableMetals.length > 0 && (
            <div className="border-b border-gray-200 pb-6">
              <h4 className="font-semibold text-gray-900 mb-4 uppercase tracking-wide text-xs">BY METAL &amp; STONE</h4>
              <div className="space-y-3">
                {displayedMetals.map((metal) => (
                  <label key={metal.label} className="flex items-center gap-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={selectedMetals.includes(metal.label)}
                      onChange={() => toggleVal(selectedMetals, metal.label, setSelectedMetals)}
                      className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                    />
                    <span className="text-sm text-gray-700 group-hover:text-green-600 flex-1">
                      {metal.label} <span className="text-gray-500">({metal.count})</span>
                    </span>
                  </label>
                ))}
                {availableMetals.length > 5 && (
                  <button
                    type="button"
                    onClick={() => setShowAllMetals((p) => !p)}
                    className="text-sm font-medium text-green-600 hover:text-green-700 pt-2"
                  >
                    {showAllMetals ? 'Show Less' : `Show More (${availableMetals.length - 5})`}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Bottom Sheet */}
      {showMobileFilters && (
        <div className="fixed inset-0 z-[100] lg:hidden" onClick={onClose}>
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
          <div
            className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl max-h-[85vh] flex flex-col animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-6 border-b border-gray-200 sticky top-0 bg-white rounded-t-3xl">
              <h3 className="text-xl font-bold text-gray-900">Filters</h3>
              <button type="button" onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div>
                <h4 className="font-semibold text-gray-900 mb-4">Product Type</h4>
                <div className="space-y-3">
                  {productTypes.map((type) => (
                    <div key={type.id} className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={selectedProductTypes.includes(type.id)}
                        onChange={() => toggleVal(selectedProductTypes, type.id, setSelectedProductTypes)}
                        className="w-5 h-5 text-green-600 border-gray-300 rounded"
                      />
                      <Link
                        to={`/products/${type.slug}`}
                        onClick={onClose}
                        className="text-base text-gray-700 hover:text-green-600 flex-1"
                      >
                        {type.label} ({type.count})
                      </Link>
                    </div>
                  ))}
                </div>
              </div>

              {availableStyles.length > 0 && (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-4 uppercase text-sm">BY STYLE</h4>
                  <div className="space-y-3">
                    {availableStyles.map((style) => (
                      <label key={style.label} className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={selectedStyles.includes(style.label)}
                          onChange={() => toggleVal(selectedStyles, style.label, setSelectedStyles)}
                          className="w-5 h-5 text-green-600 border-gray-300 rounded"
                        />
                        <span className="text-base text-gray-700">
                          {style.label} ({style.count})
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {availableMetals.length > 0 && (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-4 uppercase text-sm">BY METAL &amp; STONE</h4>
                  <div className="space-y-3">
                    {availableMetals.map((metal) => (
                      <label key={metal.label} className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={selectedMetals.includes(metal.label)}
                          onChange={() => toggleVal(selectedMetals, metal.label, setSelectedMetals)}
                          className="w-5 h-5 text-green-600 border-gray-300 rounded"
                        />
                        <span className="text-base text-gray-700">
                          {metal.label} ({metal.count})
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-200 flex gap-3 sticky bottom-0 bg-white">
              <button
                type="button"
                onClick={clearAllFilters}
                className="flex-1 px-6 py-3 border-2 border-green-600 text-green-600 rounded-lg font-medium"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg font-medium"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ProductFilter;
