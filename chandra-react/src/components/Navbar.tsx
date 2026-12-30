import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { runtimeConfig } from '../config/runtime';
import { useMobileMenu } from '../context/MobileMenuContext';
import fallbackNavData from '../data/navbar.json';

const defaultFeatureOptions = [
  { id: 1, title: 'All Designs' },
  { id: 2, title: 'Bestseller' },
  { id: 3, title: 'New Arrivals' },
  { id: 4, title: 'Trending' },
];

const Navbar: React.FC = () => {
  const { isOpen, closeMenu } = useMobileMenu();
  const navigate = useNavigate();

  const IMG_URL = runtimeConfig.imgURL.replace(/\/$/, '');
  const backendBase = runtimeConfig.backendBase.endsWith('/')
    ? runtimeConfig.backendBase
    : `${runtimeConfig.backendBase}/`;

  const [navData, setNavData] = useState<any[]>(
    Array.isArray(fallbackNavData) ? fallbackNavData : (fallbackNavData as any).items || []
  );
  const [collectionsData, setCollectionsData] = useState<any[]>([]);
  const [moreJewelleryData, setMoreJewelleryData] = useState<any>(null);
  const [categoriesWithGenders, setCategoriesWithGenders] = useState<any[]>([]);
  const [featureOptions, setFeatureOptions] = useState<any[]>([]);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [hoveredCollectionCategory, setHoveredCollectionCategory] = useState<any>(null);
  const [mobileCollectionsOpen, setMobileCollectionsOpen] = useState(false);

  const dropdownTimeoutRef = useRef<any>(null);
  const categoryContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [catRes, collRes, moreRes, genderRes, featRes] = await Promise.all([
          fetch(`${backendBase}categories/`).then((r) => r.json()).catch(() => null),
          fetch(`${backendBase}collections/dropdown`).then((r) => r.json()).catch(() => null),
          fetch(`${backendBase}more-jewellery/dropdown`).then((r) => r.json()).catch(() => null),
          fetch(`${backendBase}categories/with-genders`).then((r) => r.json()).catch(() => null),
          fetch(`${backendBase}feature-options`).then((r) => r.json()).catch(() => null),
        ]);

        if (catRes?.success && Array.isArray(catRes.data) && catRes.data.length > 0) {
          setNavData(catRes.data);
        }
        if (collRes?.success && collRes.data?.categories) {
          setCollectionsData(collRes.data.categories);
        }
        if (moreRes?.success && moreRes.data) {
          setMoreJewelleryData(moreRes.data);
        }
        if (genderRes?.success && Array.isArray(genderRes.data)) {
          setCategoriesWithGenders(genderRes.data);
        }
        if (featRes?.success && Array.isArray(featRes.data)) {
          setFeatureOptions(featRes.data);
        }
      } catch {}
    };
    fetchAll();
  }, [backendBase]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const handleMouseEnter = (title: string) => {
    if (dropdownTimeoutRef.current) clearTimeout(dropdownTimeoutRef.current);
    setActiveDropdown(title);
  };

  const handleDropdownEnter = () => {
    if (dropdownTimeoutRef.current) clearTimeout(dropdownTimeoutRef.current);
  };

  const handleMouseLeave = () => {
    dropdownTimeoutRef.current = setTimeout(() => {
      setActiveDropdown(null);
    }, 200);
  };

  const formatImg = (path?: string) => {
    if (!path) return '/CategoryCollection/1.jpg';
    if (path.startsWith('http')) return path;
    return `${IMG_URL}${path.startsWith('/') ? '' : '/'}${path}`;
  };

  const getAvailableGenders = (categorySlug?: string): string[] => {
    if (!categorySlug || !categoriesWithGenders.length) return [];
    let category = categoriesWithGenders.find(
      (c) => c.slug === categorySlug || c.slug === categorySlug.replace(/\s+/g, '-').toLowerCase()
    );
    if (!category) {
      const normalized = categorySlug.replace(/\s+/g, '-').replace(/[^\w-]/g, '').toLowerCase();
      category = categoriesWithGenders.find(
        (c) => c.slug?.toLowerCase().includes(normalized) || normalized.includes(c.slug?.toLowerCase())
      );
    }
    return Array.isArray(category?.availableGenders) ? category.availableGenders : [];
  };

  const activeItem = navData.find((item) => item.title === activeDropdown);
  const activeCollectionCat = hoveredCollectionCategory || collectionsData[0] || null;

  const activeCollectionNavItem = (() => {
    if (!activeCollectionCat) return null;
    const catSlug = (activeCollectionCat.slug || '').toLowerCase().trim();
    const catName = (activeCollectionCat.name || activeCollectionCat.title || '').toLowerCase().trim();
    return (
      navData.find((item) => {
        const iSlug = (item.slug || '').toLowerCase().trim();
        const iTitle = (item.title || '').toLowerCase().trim();
        return (catSlug && iSlug === catSlug) || (catName && iTitle === catName);
      }) ||
      navData.find((item) => {
        const iSlug = (item.slug || '').toLowerCase().trim();
        const iTitle = (item.title || '').toLowerCase().trim();
        return (
          (catSlug && (iSlug.includes(catSlug) || catSlug.includes(iSlug))) ||
          (catName && (iTitle.includes(catName) || catName.includes(iTitle)))
        );
      }) ||
      null
    );
  })();

  const activeCollectionSubStyles: string[] = (() => {
    const styles =
      activeCollectionNavItem?.subSections?.['By Style'] ||
      activeCollectionNavItem?.subSections?.['by style'];
    return Array.isArray(styles) && styles.length > 0
      ? styles
      : ['Solitaire', 'Daily Wear', 'Classic', 'Modern', 'Cocktail'];
  })();

  const activeCollectionSubMetals: string[] = (() => {
    const metals =
      activeCollectionNavItem?.subSections?.['By Metal & Stone'] ||
      activeCollectionNavItem?.subSections?.['by metal & stone'];
    return Array.isArray(metals) && metals.length > 0
      ? metals
      : ['18K Yellow Gold', '14K Rose Gold', '18K White Gold', 'Platinum', 'Diamond'];
  })();

  const getActiveCollectionPromoImage = () => {
    if (activeCollectionCat?.image) return formatImg(activeCollectionCat.image);
    const imgs = activeCollectionNavItem?.images;
    if (Array.isArray(imgs) && imgs.length > 0) return formatImg(imgs[0]);
    return '/CategoryCollection/1.jpg';
  };

  return (
    <nav className="fixed top-14 left-0 w-full bg-gradient-to-b from-green-800 via-green-700 to-green-800 shadow-sm z-[45]">
      {/* Desktop Navigation */}
      <div className="hidden lg:block">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-8">
              {navData.slice(0, 10).map((item) => {
                const itemSlug = item.slug || item.title.toLowerCase().replace(/\s+/g, '-');
                return (
                  <div
                    key={item.title}
                    className="relative group"
                    onMouseEnter={() => handleMouseEnter(item.title)}
                    onMouseLeave={handleMouseLeave}
                  >
                    <Link
                      to={`/products/${itemSlug}`}
                      onClick={() => setActiveDropdown(null)}
                      className="block py-4 text-sm font-medium text-white hover:text-green-200 transition-colors duration-200 relative"
                    >
                      {item.title}
                      <span className="absolute bottom-2 left-0 w-0 h-0.5 bg-green-300 transition-all duration-300 group-hover:w-full" />
                    </Link>
                  </div>
                );
              })}

              {/* Collections */}
              <div
                className="relative group"
                onMouseEnter={() => handleMouseEnter('Collections')}
                onMouseLeave={handleMouseLeave}
                onClick={() => setActiveDropdown((prev) => (prev === 'Collections' ? null : 'Collections'))}
              >
                <span
                  className={`block py-4 text-sm font-medium transition-colors duration-200 cursor-pointer flex items-center space-x-1 ${
                    activeDropdown === 'Collections'
                      ? 'text-green-300 font-semibold'
                      : 'text-white hover:text-green-200'
                  }`}
                >
                  <span>Collections</span>
                  <svg
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      activeDropdown === 'Collections' ? 'rotate-180' : ''
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </span>
              </div>

              {/* More Jewellery */}
              <div
                className="relative group"
                onMouseEnter={() => handleMouseEnter('More Jewellery')}
                onMouseLeave={handleMouseLeave}
              >
                <span className="block py-4 text-sm font-medium text-white hover:text-green-200 transition-colors duration-200 cursor-pointer">
                  More Jewellery
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Mega Dropdown */}
        {activeDropdown && (
          <div
            onMouseEnter={handleDropdownEnter}
            onMouseLeave={handleMouseLeave}
            className="absolute left-0 right-0 bg-white shadow-2xl z-50 max-h-[calc(100vh-4.5rem)] overflow-y-auto overscroll-contain"
          >
            {/* Regular Category Dropdown */}
            {activeDropdown !== 'Collections' && activeDropdown !== 'More Jewellery' && activeItem && (
              <div className="container mx-auto px-4 py-8">
                <div className="grid grid-cols-6 gap-8">
                  <div className="grid grid-cols-3 gap-8 col-span-4">
                    <div className="space-y-4">
                      <h3 className="font-semibold text-gray-900 text-base mb-4 uppercase tracking-wide">FEATURED</h3>
                      <ul className="space-y-3">
                        {(featureOptions.length ? featureOptions : defaultFeatureOptions).map((opt) => (
                          <li key={opt.id || opt.title}>
                            <Link
                              to={`/products/${activeItem.slug || activeItem.title.toLowerCase().replace(/\s+/g, '-')}?featured=${encodeURIComponent(opt.title)}`}
                              onClick={() => setActiveDropdown(null)}
                              className="text-base text-gray-700 hover:text-green-600"
                            >
                              {opt.title}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-4">
                      <h3 className="font-semibold text-gray-900 text-base mb-4 uppercase tracking-wide">BY STYLE</h3>
                      <ul className="space-y-3">
                        {(activeItem.subSections?.['By Style'] || []).map((subItem: string) => (
                          <li key={subItem}>
                            <Link
                              to={`/products/${activeItem.slug || activeItem.title.toLowerCase().replace(/\s+/g, '-')}?style=${encodeURIComponent(subItem)}`}
                              onClick={() => setActiveDropdown(null)}
                              className="text-base text-gray-700 hover:text-green-600"
                            >
                              {subItem}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-4">
                      <h3 className="font-semibold text-gray-900 text-base mb-4 uppercase tracking-wide">
                        BY METAL &amp; STONE
                      </h3>
                      <ul className="space-y-3">
                        {(activeItem.subSections?.['By Metal & Stone'] || []).map((subItem: string) => (
                          <li key={subItem}>
                            <Link
                              to={`/products/${activeItem.slug || activeItem.title.toLowerCase().replace(/\s+/g, '-')}?metal=${encodeURIComponent(subItem)}`}
                              onClick={() => setActiveDropdown(null)}
                              className="text-base text-gray-700 hover:text-green-600"
                            >
                              {subItem}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="col-span-2 grid grid-cols-2 gap-6">
                    {(activeItem.images || []).slice(0, 2).map((img: string, idx: number) => (
                      <div key={idx} className="relative overflow-hidden rounded-lg group cursor-pointer">
                        <img
                          src={formatImg(img)}
                          alt={`${activeItem.title} promotion ${idx + 1}`}
                          className="w-full h-64 object-cover rounded-lg transition-transform duration-300 group-hover:scale-105"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = '/CategoryCollection/1.jpg';
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {getAvailableGenders(activeItem.slug).length > 0 && (
                  <div className="flex items-center space-x-6 mt-8 pt-6 border-t border-gray-200">
                    {getAvailableGenders(activeItem.slug).map((gender, idx) => (
                      <React.Fragment key={gender}>
                        {idx > 0 && <span className="text-gray-300">|</span>}
                        <Link
                          to={`/products/${activeItem.slug}?gender=${encodeURIComponent(gender)}`}
                          onClick={() => setActiveDropdown(null)}
                          className="text-base font-medium text-gray-700 hover:text-green-600"
                        >
                          For {gender}
                        </Link>
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Collections Dropdown */}
            {activeDropdown === 'Collections' && (
              <div className="container mx-auto px-4 py-6">
                <div className="mb-5 pb-5 border-b border-gray-100">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <span className="inline-block w-2 h-2 rounded-full bg-green-600" />
                      <h3 className="font-bold text-gray-900 text-sm md:text-base tracking-wide uppercase">
                        Shop by Category
                      </h3>
                    </div>
                    <span className="text-xs text-gray-400 font-medium hidden md:inline">
                      Hover over any category to view its Features, Styles &amp; Metals
                    </span>
                  </div>

                  <div className="relative flex items-center">
                    <button
                      type="button"
                      onClick={() => categoryContainerRef.current?.scrollBy({ left: -280, behavior: 'smooth' })}
                      className="flex-shrink-0 mr-2 w-8 h-8 rounded-full bg-white shadow-md border border-gray-200 flex items-center justify-center text-gray-700 hover:text-green-600"
                      aria-label="Scroll left"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>

                    <div
                      ref={categoryContainerRef}
                      className="flex items-center gap-3 overflow-x-auto pb-2 scroll-smooth category-scroll flex-1 px-1"
                    >
                      {collectionsData.map((category) => {
                        const isSelected = activeCollectionCat?.id === category.id;
                        return (
                          <div
                            key={category.id}
                            onMouseEnter={() => setHoveredCollectionCategory(category)}
                            className="flex-shrink-0"
                          >
                            <Link
                              to={`/products/${category.slug}`}
                              onClick={() => setActiveDropdown(null)}
                              className={`flex flex-col items-center p-2 rounded-xl transition-all duration-200 group cursor-pointer border min-w-[84px] ${
                                isSelected
                                  ? 'border-green-600 bg-green-50/70 shadow-sm'
                                  : 'border-transparent hover:border-gray-200 hover:bg-gray-50'
                              }`}
                            >
                              <div
                                className={`w-14 h-14 md:w-16 md:h-16 rounded-full overflow-hidden mb-1.5 ${
                                  isSelected ? 'ring-2 ring-green-600 ring-offset-2 shadow-md' : 'group-hover:shadow'
                                }`}
                              >
                                <img
                                  src={formatImg(category.image)}
                                  alt={category.name}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).src = '/CategoryCollection/1.jpg';
                                  }}
                                />
                              </div>
                              <span
                                className={`text-xs font-semibold text-center line-clamp-1 max-w-[80px] ${
                                  isSelected ? 'text-green-700' : 'text-gray-700 group-hover:text-green-600'
                                }`}
                              >
                                {category.name}
                              </span>
                            </Link>
                          </div>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => categoryContainerRef.current?.scrollBy({ left: 280, behavior: 'smooth' })}
                      className="flex-shrink-0 ml-2 w-8 h-8 rounded-full bg-white shadow-md border border-gray-200 flex items-center justify-center text-gray-700 hover:text-green-600"
                      aria-label="Scroll right"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>
                </div>

                {activeCollectionCat && (
                  <div className="grid grid-cols-6 gap-8">
                    <div className="col-span-4">
                      <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-100">
                        <div className="flex items-center space-x-2.5">
                          <h4 className="text-sm md:text-base font-bold text-gray-900 uppercase tracking-wide">
                            {activeCollectionCat.name}
                          </h4>
                          <span className="text-[11px] bg-green-100 text-green-800 font-semibold px-2 py-0.5 rounded-full">
                            Options
                          </span>
                        </div>
                        <Link
                          to={`/products/${activeCollectionCat.slug}`}
                          onClick={() => setActiveDropdown(null)}
                          className="text-xs font-semibold text-green-600 hover:text-green-700"
                        >
                          View All {activeCollectionCat.name} &rarr;
                        </Link>
                      </div>

                      <div className="grid grid-cols-3 gap-6">
                        <div className="space-y-3">
                          <h5 className="font-bold text-xs uppercase tracking-wider text-gray-500 pb-1 border-b border-gray-100">
                            BY FEATURE
                          </h5>
                          <ul className="space-y-2">
                            {(featureOptions.length ? featureOptions : defaultFeatureOptions).map((opt) => (
                              <li key={opt.id || opt.title}>
                                <Link
                                  to={`/products/${activeCollectionCat.slug}?featured=${encodeURIComponent(opt.title)}`}
                                  onClick={() => setActiveDropdown(null)}
                                  className="text-sm text-gray-700 hover:text-green-600"
                                >
                                  {opt.title}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="space-y-3">
                          <h5 className="font-bold text-xs uppercase tracking-wider text-gray-500 pb-1 border-b border-gray-100">
                            BY STYLE
                          </h5>
                          <ul className="space-y-2">
                            {activeCollectionSubStyles.map((s) => (
                              <li key={s}>
                                <Link
                                  to={`/products/${activeCollectionCat.slug}?style=${encodeURIComponent(s)}`}
                                  onClick={() => setActiveDropdown(null)}
                                  className="text-sm text-gray-700 hover:text-green-600"
                                >
                                  {s}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="space-y-3">
                          <h5 className="font-bold text-xs uppercase tracking-wider text-gray-500 pb-1 border-b border-gray-100">
                            BY METAL &amp; STONE
                          </h5>
                          <ul className="space-y-2">
                            {activeCollectionSubMetals.map((m) => (
                              <li key={m}>
                                <Link
                                  to={`/products/${activeCollectionCat.slug}?metal=${encodeURIComponent(m)}`}
                                  onClick={() => setActiveDropdown(null)}
                                  className="text-sm text-gray-700 hover:text-green-600"
                                >
                                  {m}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>

                    <div className="col-span-2">
                      <div className="relative overflow-hidden rounded-xl shadow-sm h-full min-h-[220px]">
                        <img
                          src={getActiveCollectionPromoImage()}
                          alt={activeCollectionCat.name}
                          className="w-full h-full object-cover rounded-xl"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex flex-col justify-end p-5">
                          <span className="text-[11px] font-bold text-green-300 uppercase tracking-wider mb-1">
                            Curated Collection
                          </span>
                          <h4 className="text-white font-bold text-base md:text-lg mb-2.5">
                            {activeCollectionCat.name} Collection
                          </h4>
                          <Link
                            to={`/products/${activeCollectionCat.slug}`}
                            onClick={() => setActiveDropdown(null)}
                            className="inline-flex items-center text-xs font-semibold text-white bg-green-600 hover:bg-green-700 px-3.5 py-1.5 rounded-lg w-fit"
                          >
                            Explore Designs &rarr;
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* More Jewellery Dropdown */}
            {activeDropdown === 'More Jewellery' && moreJewelleryData && (
              <div className="container mx-auto px-4 py-8">
                <div className="grid grid-cols-6 gap-8">
                  <div className="col-span-4 grid grid-cols-4 gap-8">
                    <div>
                      <h3 className="font-semibold text-gray-900 text-base mb-4 uppercase">Shop for Women</h3>
                      <ul className="space-y-2">
                        {(moreJewelleryData.byGender?.Women || []).map((p: any) => (
                          <li key={p.id}>
                            <Link
                              to={`/products/${p.categorySlug}?gender=Women`}
                              onClick={() => setActiveDropdown(null)}
                              className="text-sm text-gray-700 hover:text-green-600"
                            >
                              {p.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 text-base mb-4 uppercase">Shop for Men</h3>
                      <ul className="space-y-2">
                        {(moreJewelleryData.byGender?.Men || []).map((p: any) => (
                          <li key={p.id}>
                            <Link
                              to={`/products/${p.categorySlug}?gender=Men`}
                              onClick={() => setActiveDropdown(null)}
                              className="text-sm text-gray-700 hover:text-green-600"
                            >
                              {p.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 text-base mb-4 uppercase">Shop for Kids</h3>
                      <ul className="space-y-2">
                        {(moreJewelleryData.byGender?.Kids || []).map((p: any) => (
                          <li key={p.id}>
                            <Link
                              to={`/products/${p.categorySlug}?gender=Kids`}
                              onClick={() => setActiveDropdown(null)}
                              className="text-sm text-gray-700 hover:text-green-600"
                            >
                              {p.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 text-base mb-4 uppercase">By Metal &amp; Stone</h3>
                      <ul className="space-y-2">
                        {(moreJewelleryData.byMetalAndStone || []).map((opt: any) => (
                          <li key={opt.name}>
                            <Link
                              to={`/products/${opt.categorySlug}?metal=${encodeURIComponent(opt.name)}`}
                              onClick={() => setActiveDropdown(null)}
                              className="text-sm text-gray-700 hover:text-green-600"
                            >
                              {opt.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="col-span-2 grid grid-cols-2 gap-6">
                    {['/navbar/imgs-promo-1.jpg', '/navbar/imgs-promo-2.jpg'].map((img, i) => (
                      <img key={i} src={img} alt="More jewellery promo" className="w-full h-64 object-cover rounded-lg" />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mobile Fullscreen Sidebar Menu */}
      {isOpen && (
        <>
          <div className="fixed inset-0 bg-black/50 z-[90] lg:hidden" onClick={closeMenu} />
          <div className="fixed top-0 left-0 h-full w-full bg-green-50 z-[100] overflow-y-auto lg:hidden">
            <div className="sticky top-0 bg-green-50 z-10 p-4 flex justify-between items-center border-b border-green-200">
              <h2 className="text-xl font-semibold text-green-800">Menu</h2>
              <button type="button" onClick={closeMenu} className="p-2 hover:bg-green-100 rounded-full">
                <svg className="w-6 h-6 text-green-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-4 space-y-6">
              <div className="grid grid-cols-2 gap-3 mt-2">
                {navData.map((item) => {
                  const itemImg = Array.isArray(item.images) ? item.images[0] : item.images;
                  const slug = item.slug || item.title.toLowerCase().replace(/\s+/g, '-');
                  return (
                    <Link
                      key={item.title}
                      to={`/products/${slug}`}
                      onClick={closeMenu}
                      className="bg-white rounded-lg p-3 shadow-sm hover:shadow-md transition-all flex items-center space-x-3"
                    >
                      <img
                        src={formatImg(itemImg)}
                        alt={item.title}
                        className="w-12 h-12 object-cover rounded"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = '/CategoryCollection/1.jpg';
                        }}
                      />
                      <span className="text-sm font-medium text-gray-800 flex-1">{item.title}</span>
                    </Link>
                  );
                })}
              </div>

              {/* Collections Accordion */}
              {collectionsData.length > 0 && (
                <div className="bg-white rounded-lg shadow-sm overflow-hidden border border-green-100">
                  <button
                    type="button"
                    onClick={() => setMobileCollectionsOpen((p) => !p)}
                    className="w-full p-3.5 flex items-center justify-between text-left hover:bg-gray-50"
                  >
                    <div>
                      <span className="text-sm font-bold text-gray-800 block">Collections</span>
                      <span className="text-[11px] text-gray-500">Shop by Category, Style &amp; Metal</span>
                    </div>
                    <svg
                      className={`w-5 h-5 text-gray-400 transition-transform ${mobileCollectionsOpen ? 'rotate-180' : ''}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {mobileCollectionsOpen && (
                    <div className="p-3 pt-1 border-t border-gray-100 space-y-3">
                      <div className="flex items-center gap-2 overflow-x-auto py-1.5 scrollbar-hide">
                        {collectionsData.map((cat) => (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setHoveredCollectionCategory(cat)}
                            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-1.5 ${
                              activeCollectionCat?.id === cat.id
                                ? 'bg-green-600 text-white border-green-600'
                                : 'bg-gray-100 text-gray-700 border-gray-200'
                            }`}
                          >
                            <span>{cat.name}</span>
                          </button>
                        ))}
                      </div>

                      {activeCollectionCat && (
                        <div className="bg-green-50/50 rounded-xl p-3 space-y-3 border border-green-100">
                          <div className="flex items-center justify-between pb-1.5 border-b border-green-200/50">
                            <span className="text-xs font-bold text-green-900 uppercase">
                              {activeCollectionCat.name} Options
                            </span>
                            <Link
                              to={`/products/${activeCollectionCat.slug}`}
                              onClick={closeMenu}
                              className="text-[11px] font-bold text-green-700"
                            >
                              View All &rarr;
                            </Link>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {activeCollectionSubStyles.map((s) => (
                              <Link
                                key={s}
                                to={`/products/${activeCollectionCat.slug}?style=${encodeURIComponent(s)}`}
                                onClick={closeMenu}
                                className="text-xs bg-white text-gray-700 px-2.5 py-1 rounded-md border border-gray-200"
                              >
                                {s}
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  navigate('/products/all');
                  closeMenu();
                }}
                className="w-full bg-white rounded-lg p-4 shadow-sm flex items-center justify-between"
              >
                <span className="text-sm font-medium text-gray-800">More Jewellery</span>
                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        </>
      )}
    </nav>
  );
};

export default Navbar;
