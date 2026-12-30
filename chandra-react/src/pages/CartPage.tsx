import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AddressSelectionModal from '../components/AddressSelectionModal';
import { runtimeConfig } from '../config/runtime';
import { useToast } from '../context/ToastContext';

const initRazorpay = () =>
  new Promise<void>((resolve, reject) => {
    if ((window as any).Razorpay) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Razorpay script'));
    document.body.appendChild(script);
  });

const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const IMG_URL = runtimeConfig.imgURL.replace(/\/$/, '');
  const backendBase = runtimeConfig.backendBase.endsWith('/')
    ? runtimeConfig.backendBase
    : `${runtimeConfig.backendBase}/`;

  const [cartItems, setCartItems] = useState<any[]>([]);
  const [subtotal, setSubtotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);

  const [showAddressModal, setShowAddressModal] = useState(false);
  const [userAddresses, setUserAddresses] = useState<any[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);

  const getToken = () => localStorage.getItem('token') || localStorage.getItem('authToken');

  const fetchCartItems = useCallback(async () => {
    try {
      setIsLoading(true);
      const token = getToken();
      if (!token) {
        navigate('/Login/login');
        return;
      }
      const res = await fetch(`${backendBase}cart/items`, {
        headers: { Authorization: `Bearer ${token}` },
      }).then((r) => r.json());

      if (res.success && res.data) {
        setCartItems(res.data.items || []);
        setSubtotal(res.data.subtotal || 0);
      }
    } catch {
    } finally {
      setIsLoading(false);
    }
  }, [backendBase, navigate]);

  useEffect(() => {
    fetchCartItems();
  }, [fetchCartItems]);

  const totalGst = useMemo(
    () => cartItems.reduce((sum, item) => sum + (parseFloat(item.gst_amount) || 0), 0),
    [cartItems]
  );

  const grandTotal = useMemo(
    () => parseFloat(String(subtotal || 0)) + totalGst,
    [subtotal, totalGst]
  );

  const removeItem = async (cartItemId: number) => {
    const token = getToken();
    const res = await fetch(`${backendBase}cart/remove`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ cartItemId }),
    }).then((r) => r.json());

    if (res.success) {
      showToast('Item Removed', 'Item removed from cart successfully', 'success');
      await fetchCartItems();
      window.dispatchEvent(new CustomEvent('cart-updated'));
    } else {
      showToast('Error', 'Failed to remove item', 'error');
    }
  };

  const clearCart = async () => {
    if (!confirm('Are you sure you want to clear your cart?')) return;
    const token = getToken();
    const res = await fetch(`${backendBase}cart/clear`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    }).then((r) => r.json());

    if (res.success) {
      setCartItems([]);
      setSubtotal(0);
      showToast('Cart Cleared', 'All items removed from cart', 'info');
      window.dispatchEvent(new CustomEvent('cart-updated'));
    }
  };

  const startPayment = async (shippingAddress: any = null) => {
    try {
      setIsProcessing(true);
      await initRazorpay();
      const token = getToken();
      const userData = JSON.parse(localStorage.getItem('user') || '{}');
      const paymentAmount = parseFloat(String(grandTotal));
      if (!token || paymentAmount <= 0) {
        setIsProcessing(false);
        return;
      }

      const orderRes = await fetch(`${backendBase}payment/initiate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ amount: paymentAmount }),
      }).then((r) => r.json());

      if (!orderRes.success) {
        showToast('Payment Error', orderRes.message || 'Failed to initiate payment', 'error');
        setIsProcessing(false);
        return;
      }

      const rzp = new (window as any).Razorpay({
        key: runtimeConfig.razorpayKeyId,
        amount: orderRes.order.amount,
        currency: 'INR',
        name: 'SRI CHANDRA JEWEL CRAFTS',
        description: `Cart Checkout - ${cartItems.length} items`,
        image: '/navbar/logo.png',
        order_id: orderRes.order.id,
        handler: async (response: any) => {
          const checkoutRes = await fetch(`${backendBase}cart/checkout`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
              address: shippingAddress,
              address_id: shippingAddress?.id,
            }),
          }).then((r) => r.json());

          if (checkoutRes.success) {
            showToast('Order Successful!', `${cartItems.length} orders created successfully!`, 'success');
            window.dispatchEvent(new CustomEvent('cart-updated'));
            const ids = (checkoutRes.orderIds || [])
              .concat(checkoutRes.purchaseIds || [])
              .concat(checkoutRes.directOrderIds || [])
              .join(',');
            navigate(
              `/purchase-success?order_id=${ids}&payment_id=${response.razorpay_payment_id}&amount=${paymentAmount}&items=${cartItems.length}`
            );
          } else {
            showToast('Order Failed', checkoutRes.message || 'Failed to create order', 'error');
          }
        },
        prefill: {
          name: userData.full_name || userData.name || 'Customer',
          email: userData.email || '',
          contact: userData.contact_number || userData.phone || '',
        },
        theme: { color: '#16a34a' },
        modal: { ondismiss: () => setIsProcessing(false) },
      });

      rzp.on('payment.failed', (resp: any) => {
        showToast('Payment Failed', resp.error?.description || 'Payment failed', 'error');
        setIsProcessing(false);
      });
      rzp.open();
    } catch {
      showToast('Payment Error', 'Payment service unavailable', 'error');
      setIsProcessing(false);
    }
  };

  const proceedToCheckout = async () => {
    const needsAddress = cartItems.some(
      (item) =>
        ['cam_product', 'rubber_mold', 'casting_model', 'direct_product'].includes(item.file_type) ||
        item.is_direct_product
    );

    if (needsAddress) {
      setLoadingAddresses(true);
      try {
        const token = getToken();
        const res = await fetch(`${backendBase}user/addresses`, {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json());
        setUserAddresses(res?.success && res?.data?.addresses ? res.data.addresses : []);
      } catch {
        setUserAddresses([]);
      } finally {
        setLoadingAddresses(false);
      }
      setShowAddressModal(true);
    } else {
      startPayment();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-b from-green-50 to-white border-b border-gray-200">
        <div className="container mx-auto px-4 py-6">
          <h1 className="text-2xl font-bold text-gray-900">Shopping Cart</h1>
          <p className="text-gray-600 mt-1">{cartItems.length} items in your cart</p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {isLoading ? (
          <div className="flex justify-center items-center py-16">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600" />
          </div>
        ) : cartItems.length === 0 ? (
          <div className="text-center py-16">
            <h3 className="text-xl font-semibold text-gray-700 mb-2">Your cart is empty</h3>
            <p className="text-gray-500 mb-6">Add some products to get started!</p>
            <Link
              to="/products"
              className="inline-block px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              {cartItems.map((item) => {
                const imgSrc = item.product_image?.startsWith('http')
                  ? item.product_image
                  : `${IMG_URL}${item.product_image?.startsWith('/') ? '' : '/'}${item.product_image || ''}`;
                return (
                  <div key={item.id} className="bg-white rounded-lg shadow-md p-4 flex gap-4">
                    <img
                      src={imgSrc}
                      alt={item.product_name}
                      className="w-24 h-24 object-cover rounded-lg"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = '/fallback/no_img2.png';
                      }}
                    />
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 mb-1">{item.product_name}</h3>
                      <p className="text-sm text-gray-600 mb-2">{item.category_name}</p>
                      <div className="text-xs text-gray-500 space-y-1">
                        {item.metal_name && <p>Metal: {item.metal_name}</p>}
                        {item.diamond_name && <p>Diamond: {item.diamond_name}</p>}
                        {item.size_name && <p>Size: {item.size_name}</p>}
                        <p>File: {item.file_type === 'stl_file' ? 'STL File' : item.file_type}</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end justify-between">
                      <div className="text-right">
                        <p className="text-lg font-bold text-green-600">
                          ₹{(parseFloat(item.file_price || 0) + (parseFloat(item.gst_amount) || 0)).toLocaleString('en-IN')}
                        </p>
                        {parseFloat(item.gst_amount) > 0 && (
                          <div className="text-[10px] text-gray-500 font-medium">
                            (₹{parseFloat(item.file_price).toLocaleString('en-IN')} + ₹
                            {parseFloat(item.gst_amount).toLocaleString('en-IN')} GST)
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="text-red-600 hover:text-red-700 text-sm font-medium"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow-md p-6 sticky top-28">
                <h3 className="text-lg font-bold mb-4">Order Summary</h3>
                <div className="space-y-3 mb-6">
                  <div className="flex justify-between text-gray-600 text-sm">
                    <span>Subtotal ({cartItems.length} items)</span>
                    <span>₹{parseFloat(String(subtotal)).toLocaleString('en-IN')}</span>
                  </div>
                  {totalGst > 0 && (
                    <div className="flex justify-between text-gray-600 text-sm">
                      <span>GST Amount</span>
                      <span>₹{totalGst.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="border-t pt-3 flex justify-between font-bold text-xl">
                    <span>Total Amount</span>
                    <span className="text-green-600">₹{grandTotal.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={proceedToCheckout}
                  className="w-full py-3 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 disabled:bg-gray-400"
                >
                  {isProcessing ? 'Processing...' : 'Proceed to Checkout'}
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={clearCart}
                  className="w-full py-2 mt-3 border border-red-600 text-red-600 font-medium rounded-lg hover:bg-red-50"
                >
                  Clear Cart
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <AddressSelectionModal
        show={showAddressModal}
        loading={loadingAddresses}
        addresses={userAddresses}
        onClose={() => setShowAddressModal(false)}
        onProceed={(addr) => {
          setShowAddressModal(false);
          startPayment(addr);
        }}
      />
    </div>
  );
};

export default CartPage;
