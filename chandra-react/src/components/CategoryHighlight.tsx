import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { runtimeConfig } from '../config/runtime';
import { formatProductSlug, resolveProductId } from '../utils/productResolver';

interface CategoryHighlightProps {
  index?: number;
}

const CategoryHighlight: React.FC<CategoryHighlightProps> = ({ index = 0 }) => {
  const navigate = useNavigate();
  const sliderRef = useRef<HTMLDivElement>(null);
  const BASE_IMAGE_URL = runtimeConfig.imgURL.replace(/\/$/, '');
  const backendBase = runtimeConfig.backendBase.endsWith('/')
    ? runtimeConfig.backendBase
    : `${runtimeConfig.backendBase}/`;

  const [collectionData, setCollectionData] = useState<any>(null);
  const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<any[]>([]);
  const [productCategories, setProductCategories] = useState<Record<number, any>>({});
  const [loading, setLoading] = useState(true);
  const [isAtStart, setIsAtStart] = useState(true);
  const [isAtEnd, setIsAtEnd] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [collRes, secRes, catRes] = await Promise.all([
          fetch(`${backendBase}doall`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'get',
              table: 'collection_category',
              where: { is_deleted: 0 },
              order_by: { display_order: 'ASC' },
            }),
          }).then((r) => r.json()).catch(() => null),
          fetch(`${backendBase}doall`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'get',
              table: 'homepage_sections',
              where: { is_deleted: 0, type: 'category-highlight' },
            }),
          }).then((r) => r.json()).catch(() => null),
          fetch(`${backendBase}doall`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'get',
              table: 'category',
              where: { is_deleted: 0 },
            }),
          }).then((r) => r.json()).catch(() => null),
        ]);

        const catMap: Record<number, any> = {};
        if (catRes?.success && Array.isArray(catRes.data)) {
          catRes.data.forEach((c: any) => {
            catMap[c.id] = { id: c.id, slug: c.slug || 'products', name: c.name };
          });
        }
        setProductCategories(catMap);

        const collRow = collRes?.data?.[index];
        if (!collRow) {
          setLoading(false);
          return;
        }

        // Parse images
        let parsedImages = collRow.images;
        if (typeof parsedImages === 'string') {
          try {
            parsedImages = JSON.parse(parsedImages);
          } catch {
            try {
              parsedImages = JSON.parse(parsedImages.replace(/'/g, '"'));
            } catch {
              parsedImages = [parsedImages];
            }
          }
        }
        setCollectionData({ ...collRow, images: parsedImages });

        // Find selectedCategories from homepage_sections
        let matchedCatIds: number[] = [];
        if (secRes?.success && Array.isArray(secRes.data)) {
          for (const section of secRes.data) {
            try {
              const sData =
                typeof section.section_data === 'string'
                  ? JSON.parse(section.section_data)
                  : section.section_data;
              const matched = sData?.items?.find((it: any) => it.id === collRow.id);
              if (matched?.selectedCategories?.length > 0) {
                matchedCatIds = matched.selectedCategories.map(Number);
                break;
              }
            } catch {}
          }
        }
        setSelectedCategories(matchedCatIds);

        // Parse selected_products
        let productIds: number[] = [];
        if (typeof collRow.selected_products === 'string') {
          try {
            productIds = JSON.parse(collRow.selected_products);
          } catch {
            productIds = collRow.selected_products
              .split(',')
              .map((id: string) => parseInt(id.trim(), 10))
              .filter((id: number) => !isNaN(id));
          }
        } else if (Array.isArray(collRow.selected_products)) {
          productIds = collRow.selected_products;
        }

        const processProduct = (product: any) => {
          let details: any = {};
          try {
            details =
              typeof product.product_details === 'string'
                ? JSON.parse(product.product_details)
                : product.product_details || {};
          } catch {}
          return {
            id: product.id,
            slug: product.slug,
            name: product.name,
            price: details.price || 0,
            images: details.images || [],
            product_details: details,
            category_id: product.category_id,
          };
        };

        if (productIds.length === 0 && matchedCatIds.length > 0) {
          const prodRes = await fetch(`${backendBase}doall`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'get',
              table: 'products',
              where: { category_id: matchedCatIds[0], is_deleted: 0, status: 'approved' },
            }),
          }).then((r) => r.json());
          if (prodRes?.success && Array.isArray(prodRes.data)) {
            setSelectedProducts(prodRes.data.map(processProduct));
          }
        } else if (productIds.length > 0) {
          const prodRes = await fetch(`${backendBase}doall`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'get',
              table: 'products',
              where: { is_deleted: 0 },
            }),
          }).then((r) => r.json());
          if (prodRes?.success && Array.isArray(prodRes.data)) {
            const all = prodRes.data.map(processProduct);
            const ordered = productIds
              .map((id) => all.find((p: any) => Number(p.id) === Number(id)))
              .filter(Boolean);
            setSelectedProducts(ordered);
          }
        }
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [index, backendBase]);

  const getImageUrl = (imagePath?: string) => {
    if (!imagePath) return '/fallback/no_img2.png';
    const clean = String(imagePath).trim().replace(/^['"\[\]\s]+|['"\[\]\s]+$/g, '');
    if (clean.startsWith('http')) return clean;
    return `${BASE_IMAGE_URL}${clean.startsWith('/') ? '' : '/'}${clean}`;
  };

  const getCollectionImage = () => {
    if (!collectionData?.images) return null;
    const img = Array.isArray(collectionData.images) ? collectionData.images[0] : collectionData.images;
    return img ? getImageUrl(img) : null;
  };

  const getTargetCategorySlug = () => {
    if (selectedCategories.length > 0 && productCategories[selectedCategories[0]]?.slug) {
      return productCategories[selectedCategories[0]].slug;
    }
    if (selectedProducts.length > 0) {
      const cat = productCategories[selectedProducts[0].category_id];
      if (cat?.slug) return cat.slug;
    }
    return null;
  };

  const goToCategory = () => {
    const slug = getTargetCategorySlug();
    navigate(slug ? `/products/${slug}` : '/products/all');
  };

  const goToProduct = (product: any) => {
    const prodId = resolveProductId(product) || product.id;
    const pSlug = formatProductSlug(product, prodId);
    const catSlug =
      productCategories[product.category_id]?.slug ||
      product.product_details?.category?.toLowerCase().replace(/\s+/g, '-') ||
      'all';
    navigate(`/products/${catSlug}/${pSlug}${prodId ? `?id=${prodId}` : ''}`);
  };

  const truncateByWords = (text: string, wordLimit: number) => {
    if (!text) return '';
    const words = text.trim().split(/\s+/);
    return words.length <= wordLimit ? text : `${words.slice(0, wordLimit).join(' ')}...`;
  };

  const updateScrollButtons = () => {
    if (!sliderRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = sliderRef.current;
    setIsAtStart(scrollLeft <= 10);
    setIsAtEnd(scrollLeft + clientWidth >= scrollWidth - 10);
  };

  if (!loading && !collectionData) return null;

  const bannerUrl = getCollectionImage();

  return (
    <section className="flex flex-col md:flex-row rounded-3xl overflow-hidden from-blue-50 to-purple-50">
      {/* Left Banner */}
      {bannerUrl ? (
        <div className="w-full md:w-1/2 p-4 sm:p-6 md:p-8 cursor-pointer" onClick={goToCategory}>
          <div className="relative w-full h-[300px] sm:h-[350px] md:h-[400px] rounded-2xl overflow-hidden shadow-lg group bg-gradient-to-br from-yellow-50 to-blue-50">
            <img
              src={bannerUrl}
              alt="Banner"
              className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-10 transition-opacity duration-300" />
            <div className="absolute bottom-4 right-4 bg-black/70 text-white text-xs px-3 py-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              View Product
            </div>
          </div>
        </div>
      ) : (
        <div className="w-full md:w-1/2 relative flex items-center justify-center h-64 sm:h-80 md:h-auto bg-gradient-to-b from-yellow-50 to-blue-50">
          <div className="text-gray-500 text-center p-4">
            <p className="text-lg font-semibold">{collectionData?.title || 'Collection'}</p>
            <p className="text-sm mt-2">No banner image available</p>
          </div>
        </div>
      )}

      {/* Right Product Slider */}
      <div className="w-full md:w-1/2 p-4 sm:p-6 relative">
        {loading ? (
          <div className="flex justify-center items-center h-48 sm:h-56 text-gray-600">
            Loading products...
          </div>
        ) : selectedProducts.length === 0 ? (
          <div className="flex justify-center items-center h-48 sm:h-56 text-gray-600">
            No products found in this collection.
          </div>
        ) : (
          <>
            <div
              ref={sliderRef}
              onScroll={updateScrollButtons}
              className="flex space-x-4 sm:space-x-6 overflow-x-auto category-scroll pb-6 snap-x snap-mandatory scroll-smooth"
            >
              {selectedProducts.map((product) => (
                <div
                  key={product.id}
                  onClick={() => goToProduct(product)}
                  className="min-w-[180px] sm:min-w-[220px] md:min-w-[260px] max-w-[180px] sm:max-w-[220px] md:max-w-[260px] bg-white rounded-2xl shadow hover:shadow-lg transition p-4 sm:p-5 text-center flex-shrink-0 snap-center cursor-pointer hover:scale-[1.02] duration-300 flex flex-col"
                >
                  <div className="relative w-full mb-4 flex-shrink-0">
                    <div className="aspect-square w-full rounded-lg overflow-hidden bg-gray-50">
                      <img
                        src={product.images?.[0] ? getImageUrl(product.images[0]) : '/fallback/no_img2.png'}
                        alt={product.name}
                        className="w-full h-full object-contain p-2"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = '/fallback/no_img2.png';
                        }}
                      />
                    </div>
                  </div>
                  <div className="flex flex-col flex-grow min-h-0">
                    <h3 className="font-bold text-gray-800 text-sm sm:text-base line-clamp-1 mb-2">
                      {product.name}
                    </h3>
                    {product.product_details?.description && (
                      <div className="text-xs text-gray-600 mb-3 line-clamp-2 flex-grow overflow-hidden">
                        {truncateByWords(product.product_details.description, 4)}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center px-2 mt-6">
              <div className="flex space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    sliderRef.current?.scrollBy({ left: -300, behavior: 'smooth' });
                    setTimeout(updateScrollButtons, 350);
                  }}
                  disabled={isAtStart}
                  className="bg-green-600 hover:bg-green-700 text-white rounded-full p-2 sm:p-3 transition disabled:opacity-50"
                  aria-label="Scroll left"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sliderRef.current?.scrollBy({ left: 300, behavior: 'smooth' });
                    setTimeout(updateScrollButtons, 350);
                  }}
                  disabled={isAtEnd}
                  className="bg-green-600 hover:bg-green-700 text-white rounded-full p-2 sm:p-3 transition disabled:opacity-50"
                  aria-label="Scroll right"
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>

              <button
                type="button"
                onClick={goToCategory}
                className="bg-green-600 hover:bg-green-700 text-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg font-semibold text-sm sm:text-base transition shadow-sm hover:shadow"
              >
                View Full Collection
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default CategoryHighlight;
