import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { websiteAPI } from '../services/api';
import { runtimeConfig } from '../config/runtime';
import { formatProductSlug, resolveProductId } from '../utils/productResolver';

const Collection: React.FC = () => {
  const navigate = useNavigate();
  const IMG_URL = runtimeConfig.imgURL.replace(/\/$/, '');
  const backendBase = runtimeConfig.backendBase.endsWith('/')
    ? runtimeConfig.backendBase
    : `${runtimeConfig.backendBase}/`;

  const [collections, setCollections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCollections = async () => {
      try {
        setLoading(true);
        const response = await websiteAPI.getCollectionSections();
        if (response?.data && Array.isArray(response.data)) {
          const transformed: any[] = [];
          for (const section of response.data) {
            try {
              const sectionData =
                typeof section.section_data === 'string'
                  ? JSON.parse(section.section_data)
                  : section.section_data;

              if (Array.isArray(sectionData?.items)) {
                for (const item of sectionData.items) {
                  if (!item) continue;
                  const imageUrls = Array.isArray(item.images)
                    ? item.images.map((img: string) =>
                        img.startsWith('http')
                          ? img
                          : `${IMG_URL}/${img.startsWith('/') ? img.slice(1) : img}`
                      )
                    : [];

                  transformed.push({
                    id: item.id || Math.random().toString(36).slice(2),
                    title: item.title || 'Collection',
                    images: imageUrls,
                    ctaLink: item.ctaLink || '/products/all',
                    selectedCategory: item.selectedCategory || null,
                    imageCategories: Array.isArray(item.imageCategories)
                      ? item.imageCategories.filter((id: any) => id !== null && id !== undefined)
                      : [],
                  });
                }
              }
            } catch {}
          }
          setCollections(transformed);
        }
      } catch {
        setCollections([]);
      } finally {
        setLoading(false);
      }
    };
    loadCollections();
  }, [IMG_URL]);

  const handleImageClick = async (item: any, imageIndex: number) => {
    try {
      const imageUrl = item.images?.[imageIndex];
      if (!imageUrl) return;
      const filename = imageUrl.split('/').pop();

      const prodRes = await fetch(`${backendBase}doall`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'get',
          table: 'products',
          where: { is_deleted: 0 },
          fields: ['id', 'slug', 'name', 'category_id', 'product_details'],
        }),
      }).then((r) => r.json());

      let matchedProduct: any = null;
      if (prodRes?.success && Array.isArray(prodRes.data)) {
        for (const product of prodRes.data) {
          try {
            const details =
              typeof product.product_details === 'string'
                ? JSON.parse(product.product_details)
                : product.product_details || {};
            const productImages: string[] = details.images || [];
            if (productImages.some((pi) => pi.includes(filename) || filename.includes(pi))) {
              matchedProduct = product;
              break;
            }
          } catch {}
        }
      }

      if (matchedProduct) {
        const catRes = await fetch(`${backendBase}doall`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'get',
            table: 'category',
            where: { id: matchedProduct.category_id, is_deleted: 0 },
            fields: ['id', 'slug'],
          }),
        }).then((r) => r.json());

        const catSlug = catRes?.data?.[0]?.slug || 'all';
        const prodId = resolveProductId(matchedProduct) || matchedProduct.id;
        const pSlug = formatProductSlug(matchedProduct, prodId);
        navigate(`/products/${catSlug}/${pSlug}${prodId ? `?id=${prodId}` : ''}`);
        return;
      }

      const categoryId =
        item.imageCategories?.[imageIndex] || item.selectedCategory || null;
      if (categoryId) {
        const catRes = await fetch(`${backendBase}doall`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'get',
            table: 'category',
            where: { id: categoryId, is_deleted: 0 },
            fields: ['id', 'slug'],
          }),
        }).then((r) => r.json());
        const catSlug = catRes?.data?.[0]?.slug || 'all';
        navigate(`/products/${catSlug}`);
        return;
      }

      navigate(item.ctaLink || '/products/all');
    } catch {
      navigate('/products/all');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <div className="w-10 h-10 border-4 border-gray-200 border-t-green-500 rounded-full animate-spin mb-3" />
        <p className="text-gray-600">Loading collections...</p>
      </div>
    );
  }

  if (collections.length === 0) return null;

  return (
    <section className="py-10 px-4 sm:px-6 md:px-10">
      <div className="flex overflow-x-auto scrollbar-hide scroll-smooth pb-4 gap-6">
        {collections.map((item) => (
          <div key={item.id} className="min-w-[280px] sm:min-w-0 space-y-4 group">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 rounded-2xl overflow-hidden">
              {item.images.slice(0, 4).map((img: string, i: number) => (
                <div
                  key={i}
                  onClick={() => handleImageClick(item, i)}
                  className="relative overflow-hidden cursor-pointer"
                >
                  <img
                    src={img}
                    alt={`${item.title} - Image ${i + 1}`}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = '/fallback/no_img2.png';
                    }}
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-all duration-300" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default Collection;
