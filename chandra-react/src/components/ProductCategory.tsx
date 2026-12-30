import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { crudAPI } from '../services/api';
import { runtimeConfig } from '../config/runtime';

const staticGiftboxCategory = {
  id: 'all',
  slug: 'all',
  title: 'Wrapped with love',
  image: '/giftbox.png',
};

const ProductCategory: React.FC = () => {
  const navigate = useNavigate();
  const IMG_URL = runtimeConfig.imgURL.replace(/\/$/, '');
  const [categories, setCategories] = useState<any[]>([staticGiftboxCategory]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoading(true);
        const result = await crudAPI.getRecords('category');
        if (result?.success && Array.isArray(result.data)) {
          const mapped = result.data
            .filter((cat: any) => cat.is_deleted === 0)
            .map((cat: any) => {
              let imageUrl = '/fallback/no_img2.png';
              if (cat.image_url) {
                try {
                  const parsed = JSON.parse(cat.image_url);
                  if (Array.isArray(parsed) && parsed.length > 0) {
                    imageUrl = parsed[0].startsWith('http')
                      ? parsed[0]
                      : `${IMG_URL}${parsed[0].startsWith('/') ? '' : '/'}${parsed[0]}`;
                  } else if (typeof parsed === 'string') {
                    imageUrl = parsed.startsWith('http')
                      ? parsed
                      : `${IMG_URL}${parsed.startsWith('/') ? '' : '/'}${parsed}`;
                  }
                } catch {
                  imageUrl = cat.image_url.startsWith('http')
                    ? cat.image_url
                    : `${IMG_URL}${cat.image_url.startsWith('/') ? '' : '/'}${cat.image_url}`;
                }
              }
              return {
                id: cat.slug || cat.id,
                slug: cat.slug || cat.id,
                title: cat.slug || cat.name || cat.title,
                image: imageUrl,
              };
            });
          setCategories([staticGiftboxCategory, ...mapped]);
        }
      } catch {
        setCategories([staticGiftboxCategory]);
      } finally {
        setLoading(false);
      }
    };
    fetchCategories();
  }, [IMG_URL]);

  if (loading) {
    return <div className="text-center py-8 text-gray-500">Loading categories...</div>;
  }

  return (
    <section
      className="p-4 sm:p-6 md:p-8 rounded-2xl w-full max-w-[1600px] mx-auto shadow-md"
      style={{ background: 'linear-gradient(to bottom, #a7f3d0 0%, #ffffff 100%)' }}
    >
      <div className="flex gap-3 sm:gap-4 md:gap-6 overflow-x-auto scrollbar-hide scroll-smooth pb-3">
        {categories.map((item, index) => (
          <div
            key={item.id || index}
            onClick={() => navigate(`/products/${item.slug || item.id}`)}
            className={`flex flex-col items-center min-w-[120px] sm:min-w-[150px] md:min-w-[180px] rounded-xl transition-all duration-300 p-3 sm:p-4 cursor-pointer flex-shrink-0 ${
              index === 0 ? 'bg-transparent' : 'bg-white shadow-sm hover:shadow-md'
            }`}
          >
            <img
              src={item.image}
              alt={item.title}
              className="w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 object-cover rounded-lg transition-transform duration-300 hover:scale-105"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/fallback/no_img2.png';
              }}
            />
            <p className="mt-2 text-xs sm:text-sm md:text-base font-semibold text-gray-700 text-center uppercase truncate w-full">
              {item.title}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default ProductCategory;
