import React from 'react';
import { Routes, Route } from 'react-router-dom';
import DefaultLayout from './layout/DefaultLayout';
import HomePage from './pages/HomePage';
import ProductsPage from './pages/ProductsPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import WishlistPage from './pages/WishlistPage';
import OrdersPage from './pages/OrdersPage';
import EnquiryPage from './pages/EnquiryPage';
import PurchaseSuccessPage from './pages/PurchaseSuccessPage';
import CategoryCollectionPage from './pages/CategoryCollectionPage';
import LoginPage from './pages/Login/LoginPage';
import CustomerSignPage from './pages/Login/CustomerSignPage';
import VendorSignPage from './pages/Login/VendorSignPage';
import ForgotPasswordPage from './pages/Login/ForgotPasswordPage';
import CustomerProfilePage from './pages/profile/CustomerProfilePage';
import VendorProfilePage from './pages/profile/VendorProfilePage';
import OurStoryPage from './pages/about/OurStoryPage';
import ContactUsPage from './pages/about/ContactUsPage';
import KnowYourJewelleryPage from './pages/about/KnowYourJewelleryPage';
import FaqPage from './pages/about/FaqPage';
import BlogsPage from './pages/about/BlogsPage';
import BlogDetailPage from './pages/about/BlogDetailPage';
import PolicyPage from './pages/about/PolicyPage';

const App: React.FC = () => {
  return (
    <DefaultLayout>
      <div className="pt-24 lg:pt-28">
        <Routes>
          <Route path="/" element={<HomePage />} />

          {/* Products & Wishlist */}
          <Route path="/products/wishlist" element={<WishlistPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/products/:category" element={<ProductsPage />} />
          <Route path="/products/:category/:id" element={<ProductDetailPage />} />
          <Route path="/product" element={<ProductDetailPage />} />

          {/* Cart, Orders, Checkout & Collections */}
          <Route path="/cart" element={<CartPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/customerorder" element={<OrdersPage />} />
          <Route path="/purchase-success" element={<PurchaseSuccessPage />} />
          <Route path="/EnquiryForm" element={<EnquiryPage />} />
          <Route path="/enquiry" element={<EnquiryPage />} />
          <Route path="/CategoryCollection" element={<CategoryCollectionPage />} />

          {/* Auth & Profile */}
          <Route path="/Login/login" element={<LoginPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/Login/customersign" element={<CustomerSignPage />} />
          <Route path="/Login/vendorsign" element={<VendorSignPage />} />
          <Route path="/Login/forgotPassword" element={<ForgotPasswordPage />} />
          <Route path="/profile/customer" element={<CustomerProfilePage />} />
          <Route path="/profile/vendor" element={<VendorProfilePage />} />

          {/* About & Policies */}
          <Route path="/about/ourstory" element={<OurStoryPage />} />
          <Route path="/about/contactus" element={<ContactUsPage />} />
          <Route path="/contact" element={<ContactUsPage />} />
          <Route path="/about/know-ur-jewellery" element={<KnowYourJewelleryPage />} />
          <Route path="/about/FAQ" element={<FaqPage />} />
          <Route path="/about/blogs" element={<BlogsPage />} />
          <Route path="/about/blog/:id" element={<BlogDetailPage />} />
          <Route path="/about/privacy-policy" element={<PolicyPage type="privacy" />} />
          <Route path="/about/return-policy" element={<PolicyPage type="return" />} />
          <Route path="/about/terms-conditions" element={<PolicyPage type="terms" />} />

          <Route path="*" element={<HomePage />} />
        </Routes>
      </div>
    </DefaultLayout>
  );
};

export default App;
