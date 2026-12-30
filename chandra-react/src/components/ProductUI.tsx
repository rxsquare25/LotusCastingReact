import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { DoAll, DoAllNoAu } from '../api/auth';
import { useToast } from '../context/ToastContext';

interface ProductUIProps {
  productData: any;
  selectedMetal?: string;
  selectedDiamond?: string;
  selectedSize?: string;
  selectedWeight?: string;
  selectedFiles?: { id: string; name: string; price?: number | null }[];
  totalPrice?: number;
  showSelectionCard?: boolean;
  relatedProducts?: any[];
}

const ProductUI: React.FC<ProductUIProps> = ({
  productData,
  selectedMetal,
  selectedDiamond,
  selectedSize,
  selectedFiles = [],
  totalPrice = 0,
  showSelectionCard = false,
  relatedProducts = [],
}) => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [reviews, setReviews] = useState<any[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [userRating, setUserRating] = useState(0);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewText, setReviewText] = useState('');
  const [modalStars, setModalStars] = useState(5);

  const currentUser = useMemo(() => {
    try {
      const s = localStorage.getItem('user');
      return s ? JSON.parse(s) : null;
    } catch {
      return null;
    }
  }, []);

  const isLoggedIn = Boolean(currentUser && (localStorage.getItem('token') || localStorage.getItem('authToken')));
  const numericProductId = productData?.productId || (!isNaN(Number(productData?.id)) ? Number(productData.id) : null);

  const fetchReviews = useCallback(async () => {
    if (!numericProductId) return;
    setLoadingReviews(true);
    try {
      const res = await DoAllNoAu({
        action: 'get',
        table: 'reviews',
        where: { product_id: numericProductId, is_deleted: 0 },
        order_by: { created_at: 'DESC' },
      });
      const list = Array.isArray(res?.data) ? res.data : res?.data?.data || [];
      setReviews(list);
    } catch {
      setReviews([]);
    } finally {
      setLoadingReviews(false);
    }
  }, [numericProductId]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, r) => acc + Number(r.stars || 0), 0);
    return sum / reviews.length;
  }, [reviews]);

  const userExistingReview = useMemo(() => {
    if (!currentUser?.id) return null;
    return reviews.find((r) => Number(r.user_id) === Number(currentUser.id)) || null;
  }, [reviews, currentUser]);

  const submitReview = async (stars: number, text: string) => {
    if (!isLoggedIn || !currentUser?.id || !numericProductId) {
      navigate('/Login/login');
      return;
    }
    setIsSubmittingRating(true);
    try {
      const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
      if (userExistingReview) {
        await DoAll({
          action: 'update',
          table: 'reviews',
          where: { id: userExistingReview.id },
          data: { stars, review: text, updated_at: now },
        });
      } else {
        await DoAll({
          action: 'insert',
          table: 'reviews',
          data: {
            product_id: numericProductId,
            user_id: currentUser.id,
            name: currentUser.full_name || currentUser.name || 'Customer',
            stars,
            review: text,
            created_at: now,
            updated_at: now,
            is_deleted: 0,
          },
        });
      }
      showToast('Review Saved', 'Thank you for your feedback!', 'success');
      setShowReviewModal(false);
      await fetchReviews();
    } catch {
      showToast('Error', 'Failed to save review', 'error');
    } finally {
      setIsSubmittingRating(false);
    }
  };

  return (
    <div className="mt-8 space-y-6">
      {/* Selection Summary Card */}
      {showSelectionCard && (
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Your Selection</h3>
          <div className="space-y-3 mb-4">
            {selectedMetal && (
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-sm text-gray-600">Metal:</span>
                <span className="text-sm font-semibold text-gray-900">{selectedMetal}</span>
              </div>
            )}
            {selectedDiamond && (
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-sm text-gray-600">Diamond Quality:</span>
                <span className="text-sm font-semibold text-gray-900">{selectedDiamond}</span>
              </div>
            )}
            {selectedSize && (
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-sm text-gray-600">Size:</span>
                <span className="text-sm font-semibold text-gray-900">{selectedSize}</span>
              </div>
            )}
          </div>

          {selectedFiles.length > 0 && (
            <div className="mb-4">
              <h4 className="text-sm font-semibold text-gray-700 mb-2">Selected Files:</h4>
              <div className="space-y-2">
                {selectedFiles.map((file) => (
                  <div key={file.id} className="flex justify-between items-center p-2 bg-green-50 rounded-lg">
                    <span className="text-sm text-gray-900">{file.name}</span>
                    <span className="text-sm font-semibold text-green-600">
                      {file.price ? `₹${Number(file.price).toLocaleString()}` : 'Enquiry'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-4 border-t">
            <div className="flex justify-between items-center mb-2">
              <span className="text-base font-semibold text-gray-700">Total Price:</span>
              <span className="text-2xl font-bold text-green-600">₹{totalPrice.toLocaleString()}</span>
            </div>
          </div>
        </div>
      )}

      {/* Product Details Section */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Product Details</h3>
        <div className="space-y-4">
          <div className="border-t pt-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-3 h-3 rounded-full bg-yellow-500 inline-block" />
              <span className="text-sm font-semibold text-gray-900">GOLD</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm text-gray-600">
              <div>
                <p>{selectedMetal || '14 KT'}</p>
                <p>{productData.metalWeight || 'Rose'}</p>
              </div>
              <div>
                <p>{productData.netWeight || '0.610 g'} (Net wt)</p>
              </div>
            </div>
          </div>

          {productData.hasDiamonds && (
            <div className="border-t pt-4">
              <div className="flex items-center gap-2 mb-3">
                <span className="w-3 h-3 rounded-full bg-blue-500 inline-block" />
                <span className="text-sm font-semibold text-gray-900">DIAMOND</span>
              </div>
              <div className="text-sm space-y-1 text-gray-600">
                <p>{selectedDiamond || 'FG-SI'}</p>
                <p>{productData.diamondWeight || '0.010 ct'} (Total wt)</p>
                <p>{productData.diamondSetting || 'Prong'}</p>
                <p>{productData.diamondCount || '3'} diamonds</p>
              </div>
            </div>
          )}

          <div className="border-t pt-4">
            <span className="text-sm font-semibold text-gray-900 block mb-2">Dimensions</span>
            <div className="grid grid-cols-2 gap-2 text-sm text-gray-600">
              <p>{productData.width || '1.55 mm'} (Width)</p>
              <p>{productData.height || '1.94 mm'} (Height)</p>
              {productData.grossWeight && <p>{productData.grossWeight} (Gross wt)</p>}
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <div className="bg-gradient-to-br from-gray-50 to-white rounded-xl shadow-lg p-6">
        <div className="flex flex-col lg:flex-row gap-6">
          <div className="lg:w-1/3">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Customer Reviews</h3>
            <div className="flex items-center gap-2 mb-2">
              <div className="flex text-yellow-400 text-2xl">
                {[1, 2, 3, 4, 5].map((star) => (
                  <span key={star}>{star <= Math.round(averageRating) ? '★' : '☆'}</span>
                ))}
              </div>
              <span className="text-3xl font-bold text-gray-900">
                {reviews.length > 0 ? averageRating.toFixed(1) : '0.0'}/5
              </span>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Based on {reviews.length} Rating{reviews.length !== 1 ? 's' : ''} &amp; Review{reviews.length !== 1 ? 's' : ''}
            </p>

            {isLoggedIn && !userExistingReview && (
              <div className="mb-4">
                <h4 className="text-sm font-semibold text-gray-700 mb-2">Quick Rate:</h4>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      disabled={isSubmittingRating}
                      onClick={() => {
                        setUserRating(star);
                        submitReview(star, '');
                      }}
                      className={`text-2xl ${star <= userRating ? 'text-yellow-400' : 'text-gray-300'}`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                if (!isLoggedIn) {
                  navigate('/Login/login');
                  return;
                }
                setModalStars(userExistingReview?.stars || 5);
                setReviewText(userExistingReview?.review || '');
                setShowReviewModal(true);
              }}
              className={`px-6 py-3 font-semibold rounded-lg transition-all shadow-md text-white ${
                isLoggedIn
                  ? 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700'
                  : 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700'
              }`}
            >
              {isLoggedIn ? (userExistingReview ? 'EDIT YOUR REVIEW' : 'WRITE A REVIEW') : 'LOGIN TO REVIEW'}
            </button>
          </div>

          <div className="lg:w-2/3">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-semibold text-gray-700">Recent Reviews</h4>
              <button
                type="button"
                onClick={fetchReviews}
                className="text-xs text-green-600 hover:underline font-medium"
              >
                {loadingReviews ? 'Loading...' : 'Refresh'}
              </button>
            </div>
            <div className="space-y-3 max-h-60 overflow-y-auto">
              {reviews.length === 0 ? (
                <div className="text-center py-8 bg-white rounded-lg border border-gray-100 text-sm text-gray-500">
                  No reviews yet. Be the first!
                </div>
              ) : (
                reviews.map((rev) => (
                  <div key={rev.id} className="p-3 bg-white rounded-lg border border-gray-100">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="text-yellow-400">
                          {'★'.repeat(Number(rev.stars || 0))}
                          {'☆'.repeat(5 - Number(rev.stars || 0))}
                        </span>
                        <span className="text-xs font-medium text-gray-700">{rev.stars}.0</span>
                      </div>
                      <span className="text-xs text-gray-500">
                        {rev.created_at ? new Date(rev.created_at).toLocaleDateString() : ''}
                      </span>
                    </div>
                    {rev.review && <p className="text-sm text-gray-700">{rev.review}</p>}
                    <p className="text-xs text-gray-500 mt-1">- {rev.name || 'Anonymous'}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Related Designs</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {relatedProducts.slice(0, 4).map((rp) => (
              <div
                key={rp.id}
                onClick={() => navigate(`/products/${rp.category_slug || 'all'}/${rp.slug || rp.id}`)}
                className="border rounded-lg p-3 cursor-pointer hover:shadow-md transition"
              >
                <img
                  src={rp.image || '/fallback/no_img2.png'}
                  alt={rp.name}
                  className="w-full h-36 object-cover rounded mb-2"
                />
                <p className="text-sm font-medium text-gray-800 line-clamp-1">{rp.name}</p>
                {rp.price > 0 && (
                  <p className="text-sm font-bold text-green-600 mt-1">₹{Number(rp.price).toLocaleString()}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Write Review Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowReviewModal(false)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-xl font-bold text-gray-900">
              {userExistingReview ? 'Edit Your Review' : 'Write a Review'}
            </h3>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setModalStars(star)}
                  className={`text-3xl ${star <= modalStars ? 'text-yellow-400' : 'text-gray-300'}`}
                >
                  ★
                </button>
              ))}
            </div>
            <textarea
              rows={4}
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Share your experience with this jewellery design..."
              className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:border-green-600"
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                className="flex-1 py-2.5 border border-gray-300 rounded-lg text-gray-700 font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmittingRating}
                onClick={() => submitReview(modalStars, reviewText)}
                className="flex-1 py-2.5 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 disabled:opacity-50"
              >
                {isSubmittingRating ? 'Submitting...' : 'Submit Review'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductUI;
