import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { DoAll } from '../api/auth';
import { runtimeConfig } from '../config/runtime';
import { useToast } from '../context/ToastContext';

const WishlistPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const IMG_URL = runtimeConfig.imgURL.replace(/\/$/, '');
  const backendBase = runtimeConfig.backendBase.endsWith('/')
    ? runtimeConfig.backendBase
    : `${runtimeConfig.backendBase}/`;

  const [wishlistItems, setWishlistItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest'>('newest');
  const [isProcessing, setIsProcessing] = useState(false);

  const getCurrentUserId = () => {
    try {
      const s = localStorage.getItem('user');
      if (s) {
        const u = JSON.parse(s);
        return u.id || u.userId || u.user_id || null;
      }
    } catch {}
    return null;
  };

  const getToken = () => localStorage.getItem('token') || localStorage.getItem('authToken');

  const fetchWishlist = useCallback(async () => {
    const uid = getCurrentUserId();
    if (!uid) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await DoAll({
        action: 'get',
        table: 'wishlist',
        where: { user_id: uid, is_deleted: 0 },
      });
      const list = Array.isArray(res?.data)
        ? res.data
        : res?.data?.wishlist || res?.data?.data || [];
      setWishlistItems(list.filter((i: any) => i.is_deleted === 0 || i.is_deleted === '0' || !i.is_deleted));
    } catch {
      setWishlistItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  const filteredItems = useMemo(() => {
    let list = [...wishlistItems];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (i) =>
          i.product_name?.toLowerCase().includes(q) ||
          i.product_category?.toLowerCase().includes(q)
      );
    }
    list.sort((a, b) => {
      const dA = new Date(a.created_at).getTime();
      const dB = new Date(b.created_at).getTime();
      return sortBy === 'newest' ? dB - dA : dA - dB;
    });
    return list;
  }, [wishlistItems, searchQuery, sortBy]);

  const removeFromWishlist = async (itemId: number) => {
    setIsProcessing(true);
    try {
      const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
      await DoAll({
        action: 'update',
        table: 'wishlist',
        where: { id: itemId },
        data: { is_deleted: 1, deleted_at: now, updated_at: now },
      });
      setWishlistItems((prev) => prev.filter((i) => i.id !== itemId));
      window.dispatchEvent(new CustomEvent('wishlist-updated'));
      showToast('Removed from wishlist', 'success');
    } finally {
      setIsProcessing(false);
    }
  };

  const clearAll = async () => {
    const uid = getCurrentUserId();
    if (!uid || !wishlistItems.length || !confirm('Clear all items from wishlist?')) return;
    setIsProcessing(true);
    try {
      const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
      await DoAll({
        action: 'update',
        table: 'wishlist',
        where: { user_id: uid, is_deleted: 0 },
        data: { is_deleted: 1, deleted_at: now, updated_at: now },
      });
      setWishlistItems([]);
      window.dispatchEvent(new CustomEvent('wishlist-updated'));
      showToast('Wishlist cleared', 'info');
    } finally {
      setIsProcessing(false);
    }
  };

  const addToCartFromWishlist = async (wishlistItemId: number) => {
    const token = getToken();
    const res = await fetch(`${backendBase}wishlist/add-to-cart`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ wishlistItemId }),
    }).then((r) => r.json());
    if (res.success) {
      await removeFromWishlist(wishlistItemId);
      window.dispatchEvent(new CustomEvent('cart-updated'));
      showToast(res.message || 'Added to cart!', 'success');
    } else {
      showToast(res.message || 'Failed to add to cart', 'error');
    }
  };

  const addAllToCart = async () => {
    const token = getToken();
    const uid = getCurrentUserId();
    const res = await fetch(`${backendBase}wishlist/add-all-to-cart`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    }).then((r) => r.json());
    if (res.success) {
      if (res.added > 0 && uid) {
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
        await DoAll({
          action: 'update',
          table: 'wishlist',
          where: { user_id: uid, is_deleted: 0 },
          data: { is_deleted: 1, deleted_at: now, updated_at: now },
        });
        setWishlistItems([]);
        window.dispatchEvent(new CustomEvent('wishlist-updated'));
      }
      window.dispatchEvent(new CustomEvent('cart-updated'));
      showToast(`${res.added || 0} items added to cart!`, 'success');
    } else {
      showToast(res.message || 'Failed to add items to cart', 'error');
    }
  };

  const uid = getCurrentUserId();

  return (
    <div className="min-h-screen bg-gray-50">
      <section className="bg-gradient-to-r from-green-50 to-white py-6">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-1">
                My <span className="text-green-700">Wishlist</span>
              </h1>
              <p className="text-gray-600 text-sm">Your saved favorite products. Add items you love and revisit them later.</p>
            </div>
            <div className="bg-white rounded-lg shadow-sm p-3 border border-green-100 min-w-[180px] flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg text-green-600">♥</div>
              <div>
                <p className="text-2xl font-bold text-gray-800">{wishlistItems.length}</p>
                <p className="text-gray-600 text-sm">Total Items</p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isProcessing || wishlistItems.length === 0}
              onClick={clearAll}
              className="px-3 py-2 border border-red-300 text-red-700 hover:bg-red-50 rounded-lg text-sm disabled:opacity-50"
            >
              Clear All
            </button>
            <button
              type="button"
              disabled={isProcessing || wishlistItems.length === 0}
              onClick={addAllToCart}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm disabled:opacity-50"
            >
              Add All to Cart
            </button>
            <button
              type="button"
              onClick={() => setSortBy((p) => (p === 'newest' ? 'oldest' : 'newest'))}
              className="px-3 py-2 border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-lg text-sm"
            >
              {sortBy === 'newest' ? 'Newest First' : 'Oldest First'}
            </button>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="py-20 text-center">
          <div className="inline-block w-12 h-12 border-4 border-gray-200 border-t-green-600 rounded-full animate-spin" />
        </div>
      ) : !uid ? (
        <div className="py-20 text-center max-w-md mx-auto px-4">
          <div className="bg-yellow-50 text-yellow-800 p-6 rounded-lg border border-yellow-200">
            <h3 className="text-lg font-bold mb-2">Login Required</h3>
            <p className="mb-4 text-sm">Please login to view your wishlist.</p>
            <button
              type="button"
              onClick={() => navigate('/Login/login')}
              className="bg-green-700 text-white py-2 px-6 rounded-lg font-medium text-sm"
            >
              Login
            </button>
          </div>
        </div>
      ) : wishlistItems.length === 0 ? (
        <div className="py-20 text-center max-w-md mx-auto px-4">
          <div className="bg-white p-8 rounded-lg shadow-sm border border-green-100">
            <h3 className="text-xl font-bold text-gray-800 mb-2">Your Wishlist is Empty</h3>
            <p className="text-gray-600 mb-6 text-sm">Start adding your favorite products to your wishlist.</p>
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="bg-green-700 text-white font-medium py-2 px-6 rounded-lg text-sm"
            >
              Browse Products
            </button>
          </div>
        </div>
      ) : (
        <section className="py-8 bg-white">
          <div className="container mx-auto px-4 max-w-7xl">
            <div className="mb-6 max-w-md">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search wishlist items..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredItems.map((item) => {
                const imgSrc = item.product_image?.startsWith('http')
                  ? item.product_image
                  : `${IMG_URL}${item.product_image?.startsWith('/') ? '' : '/'}${item.product_image || ''}`;
                const catSlug = (item.product_category || 'all').toLowerCase().replace(/\s+/g, '-');
                return (
                  <div key={item.id} className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm flex flex-col">
                    <div
                      onClick={() => navigate(`/products/${catSlug}/${item.product_slug || item.product_id}`)}
                      className="aspect-square bg-gray-50 cursor-pointer overflow-hidden"
                    >
                      <img
                        src={imgSrc}
                        alt={item.product_name}
                        className="w-full h-full object-cover hover:scale-105 transition"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = '/fallback/no_img2.png';
                        }}
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col">
                      <h3 className="font-semibold text-gray-800 text-sm line-clamp-2 mb-1">{item.product_name}</h3>
                      {item.product_price > 0 && (
                        <p className="font-bold text-green-600 mb-3">₹{Number(item.product_price).toLocaleString()}</p>
                      )}
                      <div className="mt-auto flex gap-2">
                        <button
                          type="button"
                          onClick={() => addToCartFromWishlist(item.id)}
                          className="flex-1 py-2 bg-green-600 text-white text-xs font-semibold rounded-lg hover:bg-green-700"
                        >
                          Add to Cart
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromWishlist(item.id)}
                          className="px-3 py-2 border border-red-200 text-red-600 text-xs font-semibold rounded-lg hover:bg-red-50"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default WishlistPage;
