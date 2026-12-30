import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BannerCarousel, { BannerSlide } from './BannerCarousel';
import { runtimeConfig } from '../config/runtime';
import { websiteAPI } from '../services/api';

const Hero: React.FC = () => {
  const navigate = useNavigate();
  const IMG_URL = runtimeConfig.imgURL.replace(/\/$/, '');
  const backendBase = runtimeConfig.backendBase.endsWith('/')
    ? runtimeConfig.backendBase
    : `${runtimeConfig.backendBase}/`;

  const [heroBanners, setHeroBanners] = useState<BannerSlide[]>([]);
  const [categoryMapping, setCategoryMapping] = useState<Record<number, string>>({});
  const [categoryNameMapping, setCategoryNameMapping] = useState<Record<number, string>>({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      try {
        setIsLoading(true);
        const catRes = await fetch(`${backendBase}doall`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'get',
            table: 'category',
            where: { is_deleted: 0 },
          }),
        })
          .then((r) => r.json())
          .catch(() => null);

        const idToSlug: Record<number, string> = {};
        const idToName: Record<number, string> = {};
        if (catRes?.success && Array.isArray(catRes.data)) {
          catRes.data.forEach((cat: any) => {
            if (cat.id) {
              if (cat.slug) idToSlug[cat.id] = cat.slug;
              if (cat.name || cat.title) idToName[cat.id] = cat.name || cat.title;
            }
          });
        }
        setCategoryMapping(idToSlug);
        setCategoryNameMapping(idToName);

        const bannerRes = await websiteAPI.getHeroBanners();
        if (bannerRes?.success && Array.isArray(bannerRes.data) && bannerRes.data[0]?.section_data) {
          const parsed =
            typeof bannerRes.data[0].section_data === 'string'
              ? JSON.parse(bannerRes.data[0].section_data)
              : bannerRes.data[0].section_data;

          if (Array.isArray(parsed?.items) && parsed.items.length > 0) {
            const mapped: BannerSlide[] = parsed.items.map((b: any, i: number) => {
              let selectedCategory =
                b.selectedCategory ?? b.category_id ?? b.categoryId ?? b.category ?? null;
              if (typeof selectedCategory === 'string') {
                const parsedInt = parseInt(selectedCategory, 10);
                selectedCategory = isNaN(parsedInt) ? null : parsedInt;
              }
              return {
                id: b.id || i,
                title: b.title || '',
                subtitle: b.subtitle || '',
                description: b.description || '',
                image: b.image
                  ? b.image.startsWith('http')
                    ? b.image
                    : `${IMG_URL}${b.image.startsWith('/') ? '' : '/'}${b.image}`
                  : '/banner.jpg',
                buttonText: b.cta || 'Shop Now',
                buttonLink: b.ctaLink || '/',
                type: b.type || 'image',
                selectedCategory,
                redirectToCategory: b.redirectToCategory === true || b.redirectToCategory === 'true',
                productId: b.productId || b.product_id || null,
              };
            });
            setHeroBanners(mapped);
            return;
          }
        }
        setHeroBanners([
          {
            id: 1,
            title: 'Discover Our Collection',
            subtitle: 'Premium Quality Jewelry',
            image: '/banner.jpg',
            buttonLink: '/products',
            type: 'image',
          },
        ]);
      } catch {
        setHeroBanners([
          {
            id: 1,
            title: 'Discover Our Collection',
            subtitle: 'Premium Quality Jewelry',
            image: '/banner.jpg',
            buttonLink: '/products',
            type: 'image',
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    };
    init();
  }, [IMG_URL, backendBase]);

  const getCategoryUrl = (categoryId: number) => {
    const slug = categoryMapping[categoryId];
    if (slug) return `/products/${slug}`;
    const name = categoryNameMapping[categoryId];
    if (name) {
      return `/products/${name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')}`;
    }
    return `/products/all`;
  };

  const handleBannerClick = (banner: BannerSlide) => {
    if (banner.redirectToCategory && banner.selectedCategory) {
      navigate(getCategoryUrl(banner.selectedCategory));
      return;
    }
    if (banner.productId) {
      navigate(`/products/all/${banner.productId}`);
      return;
    }
    if (banner.buttonLink) {
      if (banner.buttonLink.startsWith('http://') || banner.buttonLink.startsWith('https://')) {
        window.open(banner.buttonLink, '_blank');
      } else {
        navigate(banner.buttonLink);
      }
    }
  };

  return (
    <section className="w-full flex justify-center items-center py-5 min-h-[300px] md:min-h-[400px]">
      <div className="w-[95%] sm:w-[90%] lg:w-[96%] h-[250px] sm:h-[300px] md:h-[600px] rounded-2xl overflow-hidden shadow-[0_10px_25px_rgba(0,0,0,0.1)] cursor-pointer">
        {isLoading ? (
          <div className="w-full h-full flex items-center justify-center bg-[#f8f9fa] text-gray-500 text-lg">
            Loading banners...
          </div>
        ) : heroBanners.length > 0 ? (
          <BannerCarousel
            slides={heroBanners}
            autoPlayInterval={4000}
            showNavigation
            showDots
            containerHeight="100%"
            onImageClick={handleBannerClick}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[#f8f9fa] text-gray-400">
            No banners available
          </div>
        )}
      </div>
    </section>
  );
};

export default Hero;
