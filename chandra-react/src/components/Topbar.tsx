import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { DoAll } from '../api/auth';
import { runtimeConfig } from '../config/runtime';
import { useMobileMenu } from '../context/MobileMenuContext';
import { useToast } from '../context/ToastContext';
import { formatProductSlug, resolveProductId } from '../utils/productResolver';

const Topbar: React.FC = () => {
  const { isOpen, toggleMenu } = useMobileMenu();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const IMG_URL = runtimeConfig.imgURL.replace(/\/$/, '');
  const backendBase = runtimeConfig.backendBase.endsWith('/')
    ? runtimeConfig.backendBase
    : `${runtimeConfig.backendBase}/`;
  const API_URL = runtimeConfig.backendBase.replace(/\/$/, '');
  const website = runtimeConfig.website.toLowerCase();
  const DASHBOARD_LOGIN = runtimeConfig.dashboardLoginUrl;

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any>(null);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [showMobileSearchResults, setShowMobileSearchResults] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [showAccountDropdown, setShowAccountDropdown] = useState(false);
  const [showAccountDrawer, setShowAccountDrawer] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [cartItemsCount, setCartItemsCount] = useState(0);

  const searchDebounceRef = useRef<any>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  const formatImageUrl = (path?: string) => {
    if (!path) return '/products/fallbackimage.jpg';
    if (path.startsWith('http')) return path;
    return `${IMG_URL}${path.startsWith('/') ? '' : '/'}${path}`;
  };

  const getProductUrl = (product: any) => {
    if (!product) return '/products/all';
    const category = String(product.category_slug || product.category || 'all')
      .toLowerCase()
      .replace(/\s+/g, '-');
    const prodId = resolveProductId(product) || product.productId || product.product_id || product.id;
    const productSlug = formatProductSlug(product, prodId);
    return `/products/${category}/${productSlug}${prodId ? `?id=${prodId}` : ''}`;
  };

  const getUserId = (userObj: any) =>
    userObj?.id || userObj?.userId || userObj?.user_id || null;

  const fetchWishlistCount = useCallback(async (userObj?: any) => {
    const uid = getUserId(userObj || currentUser);
    if (!uid) {
      setWishlistCount(0);
      return;
    }
    try {
      const response = await DoAll({
        action: 'get',
        table: 'wishlist',
        where: { user_id: uid, is_deleted: 0 },
      });
      let items: any[] = [];
      if (Array.isArray(response?.data)) items = response.data;
      else if (response?.data?.success && Array.isArray(response.data.data)) items = response.data.data;
      else if (Array.isArray(response?.data?.wishlist)) items = response.data.wishlist;

      const uniqueSlugs = new Set<string>();
      items.forEach((item) => {
        if (
          item.product_slug &&
          (item.is_deleted === 0 || item.is_deleted === '0' || item.is_deleted === false)
        ) {
          uniqueSlugs.add(item.product_slug);
        }
      });
      setWishlistCount(uniqueSlugs.size);
    } catch {
      setWishlistCount(0);
    }
  }, [currentUser]);

  const fetchCartItemsCount = useCallback(async (userObj?: any) => {
    const uid = getUserId(userObj || currentUser);
    const token = localStorage.getItem('token') || localStorage.getItem('authToken');
    if (!uid || !token) {
      setCartItemsCount(0);
      return;
    }
    try {
      const response = await fetch(`${backendBase}cart/items`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (result.success && result.data) {
        setCartItemsCount(result.data.count || (result.data.items?.length ?? 0));
      }
    } catch {
      setCartItemsCount(0);
    }
  }, [backendBase, currentUser]);

  const checkAuthStatus = useCallback(() => {
    try {
      const userData = localStorage.getItem('user');
      if (userData) {
        const parsed = JSON.parse(userData);
        setCurrentUser(parsed);
        fetchWishlistCount(parsed);
        fetchCartItemsCount(parsed);
      } else {
        setCurrentUser(null);
        setWishlistCount(0);
        setCartItemsCount(0);
      }
    } catch {
      setCurrentUser(null);
      setWishlistCount(0);
      setCartItemsCount(0);
    }
  }, [fetchWishlistCount, fetchCartItemsCount]);

  useEffect(() => {
    checkAuthStatus();
    try {
      const saved = localStorage.getItem('recentSearches');
      if (saved) setRecentSearches(JSON.parse(saved));
    } catch {}
  }, [location.pathname, checkAuthStatus]);

  useEffect(() => {
    const onWishlistUpdate = () => fetchWishlistCount();
    const onCartUpdate = () => fetchCartItemsCount();
    const onAuthChange = () => checkAuthStatus();
    const onClickOutside = (e: MouseEvent) => {
      if (!(e.target as HTMLElement)?.closest('.search-container')) {
        setShowSearchResults(false);
      }
    };

    window.addEventListener('wishlist-updated', onWishlistUpdate);
    window.addEventListener('cart-updated', onCartUpdate);
    window.addEventListener('user-logged-in', onAuthChange);
    window.addEventListener('user-logged-out', onAuthChange);
    window.addEventListener('storage', onAuthChange);
    document.addEventListener('click', onClickOutside);

    (window as any).$updateWishlistCount = () => fetchWishlistCount();
    (window as any).$updateCartCount = () => fetchCartItemsCount();

    return () => {
      window.removeEventListener('wishlist-updated', onWishlistUpdate);
      window.removeEventListener('cart-updated', onCartUpdate);
      window.removeEventListener('user-logged-in', onAuthChange);
      window.removeEventListener('user-logged-out', onAuthChange);
      window.removeEventListener('storage', onAuthChange);
      document.removeEventListener('click', onClickOutside);
      delete (window as any).$updateWishlistCount;
      delete (window as any).$updateCartCount;
    };
  }, [fetchWishlistCount, fetchCartItemsCount, checkAuthStatus]);

  const saveRecentSearch = (q: string) => {
    if (!q.trim()) return;
    const updated = [q, ...recentSearches.filter((s) => s !== q)].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem('recentSearches', JSON.stringify(updated));
  };

  const searchProductsAPI = async (query: string) => {
    try {
      const response = await fetch(`${API_URL}/search/simple`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });
      const apiResult = await response.json();
      return {
        success: apiResult.success ?? false,
        data: {
          products: apiResult?.data?.products || [],
          categories: apiResult?.data?.categories || [],
          query: apiResult?.data?.query || query,
          original_query: apiResult?.data?.original_query || query,
          searchType: apiResult?.data?.searchType || 'general',
          bestMatch: apiResult?.data?.bestMatch || null,
          suggestions: apiResult?.data?.suggestions || [],
          metadata: apiResult?.data?.metadata || null,
        },
      };
    } catch {
      return {
        success: false,
        data: { products: [], categories: [], query, bestMatch: null },
      };
    }
  };

  const performSearch = async (q: string) => {
    if (!q.trim()) {
      setShowSearchResults(false);
      setShowMobileSearchResults(false);
      setSearchResults(null);
      return;
    }
    setIsLoading(true);
    setShowSearchResults(true);
    if (window.innerWidth < 1024) setShowMobileSearchResults(true);

    const result = await searchProductsAPI(q.trim());
    setSearchResults(result);
    if (result.data.products.length > 0) saveRecentSearch(q.trim());
    setIsLoading(false);
  };

  const handleSearchInput = (val: string) => {
    setSearchQuery(val);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      if (val.trim()) performSearch(val);
      else {
        setShowSearchResults(false);
        setShowMobileSearchResults(false);
        setSearchResults(null);
      }
    }, 300);
  };

  const handleSearch = async () => {
    const q = searchQuery.trim();
    if (!q) return;
    setShowSearchResults(false);
    setShowMobileSearchResults(false);

    if (searchResults?.success && searchResults.data?.bestMatch?.type === 'category') {
      navigate(`/products/${searchResults.data.bestMatch.slug}?search=${encodeURIComponent(q)}`);
      saveRecentSearch(q);
      return;
    }

    setIsLoading(true);
    const result = await searchProductsAPI(q);
    setSearchResults(result);
    setIsLoading(false);
    saveRecentSearch(q);

    if (result.success && result.data?.bestMatch?.type === 'category') {
      navigate(`/products/${result.data.bestMatch.slug}?search=${encodeURIComponent(q)}`);
    } else {
      navigate(`/products/all?search=${encodeURIComponent(q)}`);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('userType');
    localStorage.removeItem('token');
    localStorage.removeItem('authToken');
    localStorage.removeItem('isVerified');
    setCurrentUser(null);
    setWishlistCount(0);
    setCartItemsCount(0);
    setShowAccountDropdown(false);
    setShowAccountDrawer(false);
    showToast('Success', 'Logged out successfully', 'success');
    navigate('/');
  };

  const getDashboardLink = () => {
    if (!currentUser) return;
    const params = new URLSearchParams({
      vendor_id: String(currentUser.id || ''),
      user_name: String(currentUser.full_name || ''),
    }).toString();
    window.open(`${DASHBOARD_LOGIN}?${params}`, '_blank', 'noopener,noreferrer');
  };

  const isLoggedIn = Boolean(currentUser);
  const isVendorUser = currentUser?.user_type === 'vendor';
  const initials = (() => {
    if (!currentUser) return 'U';
    const name = currentUser.full_name || currentUser.name || currentUser.email || 'U';
    return name
      .split(' ')
      .map((p: string) => p.charAt(0))
      .join('')
      .toUpperCase()
      .substring(0, 2);
  })();

  const hasResults =
    Boolean(searchResults?.success) &&
    ((searchResults?.data?.products?.length || 0) > 0 ||
      (searchResults?.data?.categories?.length || 0) > 0);

  return (
    <div className="bg-white shadow-sm fixed top-0 left-0 right-0 z-50 border-b border-gray-100">
      {/* Desktop View */}
      <div className="hidden lg:block">
        <div className="container mx-auto px-4 py-2">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <div className="flex-shrink-0">
              <Link to="/" className="flex items-center gap-2">
                <img
                  src="/navbar/logo.png"
                  alt="Chandra Jewellery"
                  className="h-8 w-auto"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = '/logo.png';
                  }}
                />
              </Link>
            </div>

            {/* Search Bar */}
            <div ref={searchContainerRef} className="flex-1 max-w-xl mx-6">
              <div className="relative search-container">
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => handleSearchInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    onFocus={() => searchQuery.trim() && setShowSearchResults(true)}
                    placeholder="Search for products, brands and more"
                    className="w-full pl-10 pr-9 py-2 border border-gray-300 rounded-lg bg-white text-sm focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-100 transition-all shadow-sm"
                  />
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  <button
                    type="button"
                    onClick={handleSearch}
                    disabled={isLoading}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 bg-green-500 hover:bg-green-600 text-white rounded-md transition-colors"
                  >
                    {isLoading ? (
                      <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                        <circle cx="11" cy="11" r="7" />
                        <line x1="16.5" y1="16.5" x2="21" y2="21" />
                      </svg>
                    )}
                  </button>
                </div>

                {showSearchResults && searchQuery.trim() && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden z-50 max-h-[60vh] overflow-y-auto">
                    {isLoading ? (
                      <div className="p-3 text-center text-xs text-gray-600">Searching...</div>
                    ) : searchResults ? (
                      <div>
                        {searchResults.data?.products?.length > 0 && (
                          <div className="border-b border-gray-100">
                            <div className="px-3 py-2 bg-gray-50 flex items-center justify-between">
                              <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wider">Products</h3>
                            </div>
                            <div className="py-1">
                              {searchResults.data.products.slice(0, 6).map((product: any) => (
                                <Link
                                  key={product.id}
                                  to={getProductUrl(product)}
                                  onClick={() => setShowSearchResults(false)}
                                  className="flex items-center gap-2 px-3 py-2 hover:bg-green-50 transition-colors border-l-2 border-transparent hover:border-green-400"
                                >
                                  <img
                                    src={formatImageUrl(product.image)}
                                    alt={product.name}
                                    className="w-8 h-8 object-cover rounded"
                                    onError={(e) => {
                                      (e.currentTarget as HTMLImageElement).src = '/products/fallbackimage.jpg';
                                    }}
                                  />
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-gray-800 truncate">{product.name}</p>
                                    <span className="text-xs text-gray-500 truncate">{product.category}</span>
                                  </div>
                                </Link>
                              ))}
                            </div>
                          </div>
                        )}

                        {hasResults ? (
                          <div className="p-2 bg-gray-50">
                            <Link
                              to={
                                searchResults.data?.bestMatch?.type === 'category'
                                  ? `/products/${searchResults.data.bestMatch.slug}?search=${encodeURIComponent(searchQuery)}`
                                  : `/products/all?search=${encodeURIComponent(searchQuery)}`
                              }
                              onClick={() => setShowSearchResults(false)}
                              className="flex items-center justify-center gap-1 w-full px-3 py-2 bg-green-500 text-white rounded hover:bg-green-600 transition-colors text-xs font-semibold"
                            >
                              <span>View All Results</span>
                            </Link>
                          </div>
                        ) : (
                          <div className="p-4 text-center">
                            <p className="text-sm text-gray-600">
                              No results found for &quot;<span className="font-medium">{searchQuery}</span>&quot;
                            </p>
                            <p className="text-xs text-gray-500 mt-1">Try different keywords or check spelling</p>
                          </div>
                        )}
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Quick Actions & Icons */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Link
                  to="/products"
                  className="px-3 py-1.5 rounded-lg border border-green-500 bg-green-50 hover:bg-green-100 transition-colors flex items-center gap-2 text-sm font-medium text-green-700"
                >
                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                    <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                    </svg>
                  </div>
                  <span>All Products</span>
                </Link>

                <Link
                  to="/EnquiryForm"
                  className="px-3 py-1.5 rounded-lg border border-yellow-500 bg-yellow-50 hover:bg-yellow-100 transition-colors flex items-center gap-2 text-sm font-medium text-yellow-700"
                >
                  <div className="w-6 h-6 bg-yellow-500 rounded-full flex items-center justify-center">
                    <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <span>Enquiry</span>
                </Link>
              </div>

              <div className="flex items-center gap-2 border-l border-gray-200 pl-3">
                {/* Account Dropdown */}
                <div
                  className="relative"
                  onMouseEnter={() => setShowAccountDropdown(true)}
                  onMouseLeave={() => setShowAccountDropdown(false)}
                >
                  <button type="button" className="flex items-center gap-2 p-1 hover:bg-gray-50 rounded transition-colors">
                    {isLoggedIn ? (
                      <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white text-sm font-semibold">
                        {initials}
                      </div>
                    ) : (
                      <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      </div>
                    )}
                  </button>

                  {showAccountDropdown && (
                    <div className="absolute right-0 top-full pt-1 w-64 z-50">
                      <div className="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden">
                        {isLoggedIn ? (
                          <div className="p-3">
                            <div className="flex items-center gap-2 mb-2 pb-2 border-b border-gray-100">
                              <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                                {initials}
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="text-sm font-semibold text-gray-800 truncate">
                                  {currentUser.full_name || 'User'}
                                </h4>
                                <p className="text-xs text-gray-500 truncate">{currentUser.email}</p>
                              </div>
                            </div>

                            <div className="space-y-1">
                              {!isVendorUser ? (
                                <Link
                                  to="/orders/customerorder"
                                  onClick={() => setShowAccountDropdown(false)}
                                  className="flex items-center gap-2 px-2 py-1.5 text-sm text-gray-700 hover:text-green-600 hover:bg-green-50 rounded transition-colors"
                                >
                                  <span>My Orders</span>
                                </Link>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    getDashboardLink();
                                    setShowAccountDropdown(false);
                                  }}
                                  className="flex items-center gap-2 px-2 py-1.5 text-sm text-gray-700 hover:text-green-600 hover:bg-green-50 rounded transition-colors w-full text-left"
                                >
                                  <span>Vendor Dashboard</span>
                                </button>
                              )}

                              <Link
                                to={isVendorUser ? '/profile/vendor' : '/profile/customer'}
                                onClick={() => setShowAccountDropdown(false)}
                                className="flex items-center gap-2 px-2 py-1.5 text-sm text-gray-700 hover:text-green-600 hover:bg-green-50 rounded transition-colors"
                              >
                                <span>My Profile</span>
                              </Link>

                              <div className="pt-1 mt-1 border-t border-gray-100">
                                <button
                                  type="button"
                                  onClick={handleLogout}
                                  className="flex items-center gap-2 px-2 py-1.5 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded transition-colors w-full text-left"
                                >
                                  <span>Log Out</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="p-3">
                            <h4 className="text-sm font-semibold text-gray-800 mb-2">Welcome!</h4>
                            <p className="text-xs text-gray-600 mb-3">Sign in to access your account.</p>
                            <div className="space-y-2">
                              <Link
                                to="/Login/login"
                                onClick={() => setShowAccountDropdown(false)}
                                className="flex items-center justify-center gap-1 w-full px-3 py-2 bg-green-500 text-white rounded hover:bg-green-600 transition-colors text-xs font-semibold"
                              >
                                Sign In
                              </Link>
                              <div className="text-center">
                                <p className="text-xs text-gray-500">
                                  New?{' '}
                                  <Link
                                    to="/Login/customersign"
                                    onClick={() => setShowAccountDropdown(false)}
                                    className="text-green-600 hover:text-green-700 font-medium"
                                  >
                                    Create account
                                  </Link>
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Wishlist */}
                {website !== 'lotusjewel' && (
                  <Link to="/Products/Wishlist" className="relative p-1 hover:bg-gray-50 rounded transition-colors">
                    <svg className="w-5 h-5 text-gray-600 hover:text-red-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                    </svg>
                    {wishlistCount > 0 && (
                      <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">
                        {wishlistCount}
                      </span>
                    )}
                  </Link>
                )}

                {/* Cart */}
                {website !== 'lotusjewel' && (
                  <Link to="/cart" className="relative p-1 hover:bg-gray-50 rounded transition-colors">
                    <svg className="w-5 h-5 text-gray-600 hover:text-purple-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    {cartItemsCount > 0 && (
                      <span className="absolute -top-1 -right-1 bg-purple-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">
                        {cartItemsCount}
                      </span>
                    )}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile View */}
      <div className="lg:hidden">
        <div className="px-3 py-2">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <button type="button" onClick={toggleMenu} className="p-1.5 hover:bg-gray-100 rounded" aria-label="Toggle menu">
                {isOpen ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                ) : (
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                )}
              </button>
              <Link to="/" className="flex items-center gap-1">
                <img
                  src="/navbar/logo.png"
                  alt="Chandra Jewellery"
                  className="h-6 w-auto"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = '/logo.png';
                  }}
                />
              </Link>
            </div>

            <div className="flex items-center gap-1">
              <Link to="/products" className="p-1.5 hover:bg-green-50 rounded" aria-label="All Products">
                <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              </Link>

              <Link to="/EnquiryForm" className="p-1.5 hover:bg-yellow-50 rounded" aria-label="Enquiry">
                <svg className="w-4 h-4 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </Link>

              <button type="button" onClick={() => setShowAccountDrawer(true)} className="p-1.5 hover:bg-gray-100 rounded relative">
                {isLoggedIn ? (
                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center text-white text-xs font-semibold">
                    {initials}
                  </div>
                ) : (
                  <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                )}
              </button>

              {website !== 'lotusjewel' && (
                <Link to="/Products/Wishlist" className="relative p-1.5 hover:bg-gray-100 rounded">
                  <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                  {wishlistCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white rounded-full w-3.5 h-3.5 flex items-center justify-center text-[9px] font-bold">
                      {wishlistCount}
                    </span>
                  )}
                </Link>
              )}

              {website !== 'lotusjewel' && (
                <Link to="/cart" className="relative p-1.5 hover:bg-gray-100 rounded">
                  <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  {cartItemsCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 bg-purple-500 text-white rounded-full w-3.5 h-3.5 flex items-center justify-center text-[9px] font-bold">
                      {cartItemsCount}
                    </span>
                  )}
                </Link>
              )}
            </div>
          </div>

          {/* Mobile Search Bar */}
          <div className="relative search-container">
            <div className="relative">
              <input
                ref={mobileSearchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                onFocus={() => setShowMobileSearchResults(true)}
                placeholder="Search for products, brands and more"
                className="w-full pl-9 pr-8 py-1.5 border border-gray-300 rounded-lg bg-white text-sm focus:outline-none focus:border-green-500"
              />
              <div className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <button
                type="button"
                onClick={handleSearch}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 bg-green-500 hover:bg-green-600 text-white rounded text-xs"
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <circle cx="11" cy="11" r="7" />
                  <line x1="16.5" y1="16.5" x2="21" y2="21" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Search Overlay */}
      {showMobileSearchResults && (
        <div className="fixed inset-0 z-[100] lg:hidden" onClick={() => setShowMobileSearchResults(false)}>
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
          <div
            className="absolute top-0 left-0 right-0 bg-white rounded-b-lg shadow-lg border-t border-gray-200 max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-white border-b border-gray-200 py-3 px-4 flex items-center justify-between">
              <div className="flex-1 relative">
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => handleSearchInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  placeholder="Search for products, brands and more"
                  className="w-full pl-9 pr-8 py-2 border border-gray-300 rounded-lg bg-white text-sm focus:outline-none focus:border-green-500"
                />
                <div className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowMobileSearchResults(false)}
                className="ml-2 p-1 hover:bg-gray-100 rounded text-sm font-medium text-gray-600"
              >
                Cancel
              </button>
            </div>

            <div className="p-2">
              {isLoading ? (
                <div className="p-4 text-center text-sm text-gray-600">Searching...</div>
              ) : searchQuery.trim() && searchResults ? (
                <>
                  {searchResults.data?.products?.length > 0 ? (
                    <div className="space-y-1 mb-3">
                      <h3 className="text-sm font-semibold text-gray-600 px-2">Products</h3>
                      {searchResults.data.products.slice(0, 8).map((product: any) => (
                        <Link
                          key={product.id}
                          to={getProductUrl(product)}
                          onClick={() => setShowMobileSearchResults(false)}
                          className="flex items-center gap-3 px-3 py-2 hover:bg-green-50 rounded"
                        >
                          <img
                            src={formatImageUrl(product.image)}
                            alt={product.name}
                            className="w-10 h-10 object-cover rounded"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = '/products/fallbackimage.jpg';
                            }}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-800 truncate">{product.name}</p>
                            <span className="text-xs text-gray-500">{product.category}</span>
                          </div>
                        </Link>
                      ))}
                      <button
                        type="button"
                        onClick={handleSearch}
                        className="w-full mt-2 px-4 py-2.5 bg-green-500 text-white rounded text-sm font-semibold"
                      >
                        View All Results
                      </button>
                    </div>
                  ) : (
                    <div className="p-6 text-center text-sm text-gray-600">
                      No results found for &quot;{searchQuery}&quot;
                    </div>
                  )}
                </>
              ) : (
                recentSearches.length > 0 && (
                  <div className="p-2">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-semibold text-gray-600">Recent Searches</h3>
                      <button
                        type="button"
                        onClick={() => {
                          setRecentSearches([]);
                          localStorage.removeItem('recentSearches');
                        }}
                        className="text-xs text-red-500"
                      >
                        Clear All
                      </button>
                    </div>
                    {recentSearches.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          setSearchQuery(s);
                          performSearch(s);
                        }}
                        className="block w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Account Drawer */}
      {showAccountDrawer && (
        <div className="fixed inset-0 z-[100] lg:hidden" onClick={() => setShowAccountDrawer(false)}>
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
          <div
            className="absolute right-0 top-0 bottom-0 w-72 bg-white shadow-2xl p-4 overflow-y-auto animate-slide-in-right"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-3 border-b border-gray-200 mb-4">
              <h3 className="font-bold text-gray-800">Account</h3>
              <button type="button" onClick={() => setShowAccountDrawer(false)} className="p-1 text-gray-500">
                ✕
              </button>
            </div>

            {isLoggedIn ? (
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center text-white font-semibold">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-semibold text-gray-800 truncate">{currentUser.full_name || 'User'}</h4>
                    <p className="text-xs text-gray-500 truncate">{currentUser.email}</p>
                  </div>
                </div>
                <div className="space-y-1">
                  <Link
                    to={isVendorUser ? '/profile/vendor' : '/profile/customer'}
                    onClick={() => setShowAccountDrawer(false)}
                    className="block px-3 py-2 text-gray-700 hover:bg-gray-50 rounded"
                  >
                    My Profile
                  </Link>
                  {!isVendorUser ? (
                    <Link
                      to="/orders/customerorder"
                      onClick={() => setShowAccountDrawer(false)}
                      className="block px-3 py-2 text-gray-700 hover:bg-gray-50 rounded"
                    >
                      My Orders
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        getDashboardLink();
                        setShowAccountDrawer(false);
                      }}
                      className="block w-full text-left px-3 py-2 text-gray-700 hover:bg-gray-50 rounded"
                    >
                      Vendor Dashboard
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="block w-full text-left px-3 py-2 text-red-600 hover:bg-red-50 rounded mt-2 border-t border-gray-100 pt-3"
                  >
                    Log Out
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center space-y-3">
                <h4 className="font-semibold text-gray-800">Welcome!</h4>
                <p className="text-sm text-gray-600">Sign in to access your account</p>
                <Link
                  to="/Login/login"
                  onClick={() => setShowAccountDrawer(false)}
                  className="block w-full px-4 py-2.5 bg-green-500 text-white rounded font-semibold text-sm"
                >
                  Sign In
                </Link>
                <p className="text-sm text-gray-600">
                  New?{' '}
                  <Link
                    to="/Login/customersign"
                    onClick={() => setShowAccountDrawer(false)}
                    className="text-green-600 font-medium"
                  >
                    Sign up
                  </Link>
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Topbar;
