import React, { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

const PurchaseSuccessPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('order_id') || searchParams.get('order_ids') || '';
  const paymentId = searchParams.get('payment_id') || '';
  const amount = searchParams.get('amount') || '';
  const product = searchParams.get('product') || searchParams.get('items') || '';

  useEffect(() => {
    localStorage.removeItem('pendingPurchase');
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-green-50 flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-white rounded-3xl shadow-xl border border-emerald-100 p-8 text-center">
        <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-10 h-10 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <h1 className="text-3xl font-bold text-gray-900 mb-2">Payment Successful!</h1>
        <p className="text-gray-600 mb-6">
          Thank you for your purchase. Your order has been confirmed.
        </p>

        <div className="bg-gray-50 rounded-2xl p-5 mb-6 text-left space-y-2 border border-gray-100">
          {product && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Product / Items</span>
              <span className="font-semibold text-gray-900">{product}</span>
            </div>
          )}
          {orderId && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Order ID</span>
              <span className="font-semibold text-gray-900">#{orderId}</span>
            </div>
          )}
          {paymentId && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Payment ID</span>
              <span className="font-mono text-xs font-semibold text-gray-900">{paymentId}</span>
            </div>
          )}
          {amount && (
            <div className="flex justify-between text-sm pt-2 border-t border-gray-200">
              <span className="text-gray-600 font-medium">Amount Paid</span>
              <span className="font-bold text-emerald-700 text-base">
                ₹{Number(amount).toLocaleString('en-IN')}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            to="/orders/customerorder?tab=purchases"
            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-5 rounded-xl transition text-sm"
          >
            View My Orders
          </Link>
          <Link
            to="/"
            className="flex-1 bg-white hover:bg-gray-50 text-gray-800 border border-gray-200 font-semibold py-3 px-5 rounded-xl transition text-sm"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
};

export default PurchaseSuccessPage;
