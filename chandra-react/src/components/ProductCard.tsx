import React, { useEffect, useMemo, useState } from 'react';
import { DoAll } from '../api/auth';
import { runtimeConfig } from '../config/runtime';
import { useToast } from '../context/ToastContext';
import { fetchGstSettings, getTaxRateForFile } from '../utils/gst';
import { parseProductImages } from '../utils/productResolver';

interface ProductCardProps {
  product: any;
  enableAutoSlide?: boolean;
  currentMode?: 'design' | 'product';
  gstSettings?: any;
  onBuyClick?: (product: any) => void;
  onClick?: (product: any) => void;
}

const ProductCard: React.FC<ProductCardProps> = ({
  product,
  enableAutoSlide = false,
  currentMode = 'design',
  gstSettings: propGstSettings = null,
  onBuyClick,
  onClick,
}) => {
  const { showToast } = useToast();
  const IMG_URL = runtimeConfig.imgURL.replace(/\/$/, '');
  const website = runtimeConfig.website.toLowerCase();

  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isInWishlist, setIsInWishlist] = useState(false);
  const [isWishlistLoading, setIsWishlistLoading] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [gstSettings, setGstSettings] = useState<any>(propGstSettings);

  const displayImages = useMemo(() => {
    let imgs = parseProductImages(product.images);
    if (imgs.length === 0) imgs = parseProductImages(product.product_images);
    if (imgs.length === 0 && product.image) imgs = [product.image];
    return imgs.length > 0 ? imgs : ['/fallback/no_img2.png'];
  }, [product]);

  const currentImage = useMemo(() => {
    const imagePath = displayImages[currentImageIndex] || displayImages[0];
    if (!imagePath) return '/fallback/no_img2.png';
    if (imagePath.startsWith('http') || imagePath.startsWith('/fallback/') || imagePath.startsWith('/products/')) {
      return imagePath;
    }
    return `${IMG_URL}${imagePath.startsWith('/') ? '' : '/'}${imagePath}`;
  }, [displayImages, currentImageIndex, IMG_URL]);

  useEffect(() => {
    if (!propGstSettings) {
      fetchGstSettings().then((s) => setGstSettings(s));
    } else {
      setGstSettings(propGstSettings);
    }
  }, [propGstSettings]);

  const getCurrentUserId = (): number | string | null => {
    try {
      const userStr = localStorage.getItem('user');
      if (userStr) {
        const u = JSON.parse(userStr);
        return u.id || u.userId || u.user_id || null;
      }
      const userInfoStr = localStorage.getItem('userInfo');
      if (userInfoStr) {
        const ui = JSON.parse(userInfoStr);
        return ui.id || ui.userId || ui.user_id || null;
      }
    } catch {}
    return null;
  };

  useEffect(() => {
    const uid = getCurrentUserId();
    if (!uid || !product?.id) {
      setIsInWishlist(false);
      return;
    }
    DoAll({
      action: 'get',
      table: 'wishlist',
      where: { user_id: uid, product_slug: product.id, is_deleted: 0 },
    })
      .then((res) => {
        const data = Array.isArray(res?.data)
          ? res.data
          : res?.data?.wishlist || res?.data?.data || [];
        const match = data.find(
          (item: any) =>
            (item.is_deleted === 0 || item.is_deleted === '0' || item.is_deleted === false) &&
            item.product_slug === product.id
        );
        setIsInWishlist(Boolean(match));
      })
      .catch(() => {});
  }, [product?.id]);

  useEffect(() => {
    if (!enableAutoSlide || displayImages.length <= 1 || isHovering) return;
    const timer = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % displayImages.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [enableAutoSlide, displayImages.length, isHovering]);

  const priceWithGst = useMemo(() => {
    const price = parseFloat(product.price || 0);
    const s = propGstSettings || gstSettings || {};
    const hasStlFiles =
      Array.isArray(product.variants) &&
      product.variants.some((v: any) => Array.isArray(v.files) && v.files.some((f: any) => f.file_type === 'stl_file'));

    const isDirect =
      !hasStlFiles &&
      Boolean(
        product.isDirectProduct === true ||
          product.is_direct_product === 1 ||
          product.is_direct_product === '1' ||
          (website === 'lotusjewel' && product.lotusjewel_direct_price > 0)
      );

    let appliedRate = 0;
    if (isDirect) {
      appliedRate = getTaxRateForFile('direct_product', s);
    } else {
      let fileType = 'stl_file';
      if (Array.isArray(product.variants)) {
        for (const v of product.variants) {
          if (Array.isArray(v.files)) {
            const match = v.files.find((f: any) => f && f.price && parseFloat(f.price) === price);
            if (match?.file_type) {
              fileType = match.file_type;
              break;
            }
          }
        }
      }
      appliedRate = getTaxRateForFile(fileType, s);
    }

    const tax = (price * appliedRate) / 100;
    return {
      base: Math.round(price),
      rate: appliedRate,
      gst: Math.round(tax),
      total: Math.round(price + tax),
    };
  }, [product, propGstSettings, gstSettings, website]);

  const toggleWishlist = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const uid = getCurrentUserId();
    if (!uid) {
      showToast('Please login to add items to wishlist', 'warning');
      return;
    }

    setIsWishlistLoading(true);
    try {
      const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
      if (isInWishlist) {
        const res = await DoAll({
          action: 'get',
          table: 'wishlist',
          where: { user_id: uid, product_slug: product.id, is_deleted: 0 },
        });
        const list = Array.isArray(res?.data) ? res.data : res?.data?.wishlist || res?.data?.data || [];
        if (list[0]?.id) {
          await DoAll({
            action: 'update',
            table: 'wishlist',
            where: { id: list[0].id },
            data: { is_deleted: 1, deleted_at: now, updated_at: now },
          });
        }
        setIsInWishlist(false);
        showToast('Product removed from wishlist!', 'success');
        window.dispatchEvent(new CustomEvent('wishlist-updated'));
      } else {
        const pImg = displayImages[0] || '/fallback/no_img2.png';
        const fullImg =
          !pImg.startsWith('http') && !pImg.startsWith(IMG_URL) && !pImg.startsWith('/fallback/')
            ? `${IMG_URL}${pImg.startsWith('/') ? '' : '/'}${pImg}`
            : pImg;

        let numericProductId = product.productId || product.product_id || null;
        let variantObj = product.variants?.[0] || {};

        if (!numericProductId) {
          const prodRes = await DoAll({
            action: 'get',
            table: 'products',
            where: { slug: product.id, is_deleted: 0 },
          }).catch(() => null);
          const prodData = Array.isArray(prodRes?.data)
            ? prodRes.data
            : prodRes?.data?.products || prodRes?.data?.data || [];
          if (prodData[0]?.id) numericProductId = prodData[0].id;
        }

        await DoAll({
          action: 'insert',
          table: 'wishlist',
          data: {
            user_id: uid,
            product_id: numericProductId,
            variant_id: variantObj.id || null,
            product_slug: product.id,
            metal_option_id: variantObj.metal_option_id || null,
            diamond_option_id: variantObj.diamond_option_id || null,
            size_option_id: variantObj.size_option_id || null,
            weight_option_id: variantObj.weight_option_id || null,
            product_name: product.name || '',
            product_image: fullImg,
            product_price: product.price || 0,
            product_category: product.category || '',
            original_price: product.originalPrice || null,
            metal_type: product.metal || null,
            diamond_type: product.diamond || null,
            badge: product.badge || null,
            try_at_home: product.tryAtHome || false,
            created_at: now,
            updated_at: now,
            is_deleted: 0,
            deleted_at: null,
          },
        });
        setIsInWishlist(true);
        showToast('Product added to wishlist!', 'success');
        window.dispatchEvent(new CustomEvent('wishlist-updated'));
      }
    } catch {
      showToast('Error updating wishlist', 'error');
    } finally {
      setIsWishlistLoading(false);
    }
  };

  return (
    <div
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      onClick={() => onClick && onClick(product)}
      className="bg-white rounded-lg overflow-hidden group relative transition-all duration-300 hover:shadow-xl hover:-translate-y-1 border border-gray-100 flex flex-col h-full cursor-pointer"
    >
      {product.badge && (
        <div className="absolute top-2 md:top-3 left-2 md:left-3 z-10">
          <span
            className={`px-2 py-0.5 md:px-3 md:py-1 rounded-md text-[10px] md:text-xs font-bold ${
              product.badge === 'BESTSELLER' ? 'bg-yellow-500 text-gray-900' : 'bg-yellow-400 text-gray-900'
            }`}
          >
            {product.badge}
          </span>
        </div>
      )}

      {currentMode !== 'product' && (
        <button
          type="button"
          onClick={toggleWishlist}
          disabled={isWishlistLoading}
          className="absolute top-2 md:top-3 right-2 md:right-3 z-10 p-1.5 md:p-2 rounded-full bg-white/80 hover:bg-white transition-all"
          aria-label="Toggle wishlist"
        >
          {isWishlistLoading ? (
            <svg className="w-4 h-4 md:w-5 md:h-5 animate-spin text-gray-600" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4} />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          ) : (
            <svg
              className={`w-4 h-4 md:w-5 md:h-5 transition-colors ${
                isInWishlist ? 'text-red-500 fill-current' : 'text-gray-600'
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
              />
            </svg>
          )}
        </button>
      )}

      {/* Image Slideshow */}
      <div className="relative w-full pt-[100%] bg-gradient-to-br from-gray-50 to-gray-100 overflow-hidden">
        <img
          src={currentImage}
          alt={product.name}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = '/products/fallbackimage.jpg';
          }}
        />

        {displayImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setCurrentImageIndex((prev) => (prev - 1 + displayImages.length) % displayImages.length);
              }}
              className="absolute left-1 md:left-2 top-1/2 -translate-y-1/2 p-1 md:p-2 rounded-full bg-white/90 hover:bg-white shadow-md opacity-0 group-hover:opacity-100 transition-all"
            >
              <svg className="w-4 h-4 md:w-5 md:h-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setCurrentImageIndex((prev) => (prev + 1) % displayImages.length);
              }}
              className="absolute right-1 md:right-2 top-1/2 -translate-y-1/2 p-1 md:p-2 rounded-full bg-white/90 hover:bg-white shadow-md opacity-0 group-hover:opacity-100 transition-all"
            >
              <svg className="w-4 h-4 md:w-5 md:h-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
              {displayImages.map((_, idx) => (
                <div
                  key={idx}
                  className={`h-1.5 md:h-2 rounded-full transition-all ${
                    currentImageIndex === idx ? 'bg-green-500 w-4' : 'bg-white/70 w-1.5 md:w-2'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Product Info */}
      <div className="p-2 md:p-4 flex flex-col flex-1 bg-gradient-to-b from-white to-gray-50">
        <div className="flex items-center gap-1.5 md:gap-2 mb-2 flex-wrap">
          <span className="text-base md:text-xl font-bold text-green-600">
            ₹{priceWithGst.total.toLocaleString('en-IN')}
          </span>
          {priceWithGst.gst > 0 && (
            <span className="text-[10px] md:text-xs text-gray-500">
              (₹{priceWithGst.base.toLocaleString('en-IN')} + ₹{priceWithGst.gst.toLocaleString('en-IN')} GST)
            </span>
          )}
          {product.discount && product.originalPrice ? (
            <span className="ml-auto px-2 py-0.5 bg-green-100 text-green-700 text-xs font-semibold rounded-md">
              {Math.round((product.discount / product.originalPrice) * 100)}% OFF
            </span>
          ) : null}
        </div>

        <h3 className="text-xs md:text-sm text-gray-800 font-medium line-clamp-2 flex-1 mb-3 leading-relaxed">
          {product.name}
        </h3>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onBuyClick && onBuyClick(product);
            }}
            className={`flex-1 py-2 md:py-2.5 text-white text-xs md:text-sm font-bold rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 active:scale-95 ${
              currentMode === 'product'
                ? 'bg-gradient-to-r from-blue-500 via-blue-600 to-blue-700'
                : 'bg-gradient-to-r from-green-500 via-green-600 to-green-700'
            }`}
          >
            <span className="flex items-center justify-center gap-2">
              {currentMode === 'product' ? 'ENQUIRE' : 'BUY'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
