import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const knowYourJewelleryLinks = [
  { id: 'diamond', label: 'Diamond guide' },
  { id: 'jewellery', label: 'Jewellery guide' },
  { id: 'gemstones', label: 'Gemstones guide' },
  { id: 'gold', label: 'Gold rate' },
  { id: 'treasure', label: 'Treasure chest' },
  { id: 'glossary', label: 'Glossary' },
];

const customerServiceLinks = [
  { label: 'Return policy', path: '/about/return-policy' },
  { label: 'Terms & Conditions', path: '/about/terms-conditions' },
  { label: 'Contact Us', path: '/about/contactus' },
  { label: 'Privacy Policy', path: '/about/privacy-policy' },
  { label: 'FAQ', path: '/about/FAQ' },
];

const aboutUsLinks = [
  { label: 'Our story', path: '/about/ourstory' },
  { label: 'Blog', path: '/about/blogs' },
];

const Footer: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    knowYourJewellery: false,
    customerService: false,
    aboutUs: false,
    contactUs: false,
  });

  const toggleAccordion = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const navigateToGuide = (guideId: string) => {
    setOpenSections((prev) => ({ ...prev, knowYourJewellery: false }));
    navigate(`/about/know-ur-jewellery?guide=${guideId}`);
  };

  const handleNavigate = (path: string) => {
    setOpenSections({
      knowYourJewellery: false,
      customerService: false,
      aboutUs: false,
      contactUs: false,
    });
    navigate(path);
  };

  const handleCall = () => {
    window.location.href = 'tel:+919445844624';
  };
  const handleWhatsApp = () => {
    window.open('https://wa.me/+919445844624', '_blank');
  };
  const handleEmail = () => {
    window.location.href = 'mailto:info@rxsquare.in';
  };

  return (
    <footer className="bg-[#f8fafc] text-text-dark-emerald px-6 py-10 lg:px-20">
      {/* Desktop & Tablet Layout */}
      <div className="hidden md:grid md:grid-cols-4 gap-8">
        <div>
          <h3 className="font-semibold text-lg mb-4 text-purple-petal border-b border-purple-petal pb-2">
            Know Your Jewellery
          </h3>
          <ul className="space-y-2">
            {knowYourJewelleryLinks.map((link) => (
              <li
                key={link.id}
                onClick={() => navigateToGuide(link.id)}
                className="text-gray-700 hover:text-purple-petal cursor-pointer transition-colors duration-200 text-sm py-1"
              >
                {link.label}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-semibold text-lg mb-4 text-dark-leaf-green border-b border-dark-leaf-green pb-2">
            Customer Service
          </h3>
          <ul className="space-y-2">
            {customerServiceLinks.map((link) => (
              <li key={link.label} className="py-1">
                <button
                  type="button"
                  onClick={() => handleNavigate(link.path)}
                  className="text-gray-700 hover:text-dark-leaf-green cursor-pointer transition-colors duration-200 text-sm block text-left"
                >
                  {link.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-semibold text-lg mb-4 text-orange-accent border-b border-orange-accent pb-2">
            About Us
          </h3>
          <ul className="space-y-2">
            {aboutUsLinks.map((link) => (
              <li key={link.label} className="py-1">
                <button
                  type="button"
                  onClick={() => handleNavigate(link.path)}
                  className={`cursor-pointer transition-colors duration-200 text-sm block text-left ${
                    location.pathname === link.path
                      ? 'text-orange-accent font-medium'
                      : 'text-gray-700 hover:text-orange-accent'
                  }`}
                >
                  {link.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="text-sm text-gray-700">
          <h3 className="font-semibold text-lg mb-4 text-light-leaf-green border-b border-light-leaf-green pb-2">
            Contact Us
          </h3>
          <div className="mb-4">
            <h4 className="font-semibold text-text-dark-emerald mb-2">SRI CHANDRA JEWEL CRAFTS</h4>
            <p className="leading-relaxed text-sm">
              No:3, Badriveeraswamy Street,
              <br />
              Park Town, Chennai,
              <br />
              Tamil Nadu 600003.
            </p>
          </div>
          <div className="mb-4">
            <h4 className="font-semibold text-text-dark-emerald mb-2 text-xs uppercase">
              24X7 ENQUIRY SUPPORT ( ALL DAYS )
            </h4>
            <p>
              <a href="mailto:cjcdiamonds@gmail.com" className="text-dark-blue-stem hover:underline">
                cjcdiamonds@gmail.com
              </a>
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleCall}
              className="flex items-center justify-center bg-green-500 text-white p-3 rounded-full hover:bg-green-800 transition-colors"
              title="Call Us"
            >
              <i className="fas fa-phone w-5 h-5 flex items-center justify-center" />
            </button>
            <button
              type="button"
              onClick={handleWhatsApp}
              className="flex items-center justify-center bg-green-500 text-white p-3 rounded-full hover:bg-green-800 transition-colors"
              title="WhatsApp"
            >
              <i className="fab fa-whatsapp w-5 h-5 flex items-center justify-center text-lg" />
            </button>
            <button
              type="button"
              onClick={handleEmail}
              className="flex items-center justify-center bg-green-500 text-white p-3 rounded-full hover:bg-green-800 transition-colors"
              title="Email"
            >
              <i className="fas fa-envelope w-5 h-5 flex items-center justify-center" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Layout (Accordion) */}
      <div className="md:hidden space-y-2">
        <div className="border border-gray-200 rounded-lg">
          <button
            type="button"
            className="w-full flex justify-between items-center text-left p-4"
            onClick={() => toggleAccordion('knowYourJewellery')}
          >
            <span className="font-semibold text-purple-petal">Know Your Jewellery</span>
            <span className="text-purple-petal text-lg font-medium">
              {openSections.knowYourJewellery ? '−' : '+'}
            </span>
          </button>
          {openSections.knowYourJewellery && (
            <ul className="px-4 pb-4 text-sm text-gray-700 space-y-2">
              {knowYourJewelleryLinks.map((link) => (
                <li
                  key={link.id}
                  onClick={() => navigateToGuide(link.id)}
                  className="hover:text-purple-petal cursor-pointer py-1"
                >
                  {link.label}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border border-gray-200 rounded-lg">
          <button
            type="button"
            className="w-full flex justify-between items-center text-left p-4"
            onClick={() => toggleAccordion('customerService')}
          >
            <span className="font-semibold text-dark-leaf-green">Customer Service</span>
            <span className="text-dark-leaf-green text-lg font-medium">
              {openSections.customerService ? '−' : '+'}
            </span>
          </button>
          {openSections.customerService && (
            <ul className="px-4 pb-4 text-sm text-gray-700 space-y-2">
              {customerServiceLinks.map((link) => (
                <li key={link.label} className="py-1">
                  <button
                    type="button"
                    onClick={() => handleNavigate(link.path)}
                    className="hover:text-dark-leaf-green cursor-pointer text-sm block"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border border-gray-200 rounded-lg">
          <button
            type="button"
            className="w-full flex justify-between items-center text-left p-4"
            onClick={() => toggleAccordion('aboutUs')}
          >
            <span className="font-semibold text-orange-accent">About Us</span>
            <span className="text-orange-accent text-lg font-medium">
              {openSections.aboutUs ? '−' : '+'}
            </span>
          </button>
          {openSections.aboutUs && (
            <ul className="px-4 pb-4 text-sm text-gray-700 space-y-2">
              {aboutUsLinks.map((link) => (
                <li key={link.label} className="py-1">
                  <button
                    type="button"
                    onClick={() => handleNavigate(link.path)}
                    className="hover:text-orange-accent cursor-pointer text-sm block"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border border-gray-200 rounded-lg">
          <button
            type="button"
            className="w-full flex justify-between items-center text-left p-4"
            onClick={() => toggleAccordion('contactUs')}
          >
            <span className="font-semibold text-light-leaf-green">Contact Us</span>
            <span className="text-light-leaf-green text-lg font-medium">
              {openSections.contactUs ? '−' : '+'}
            </span>
          </button>
          {openSections.contactUs && (
            <div className="px-4 pb-4 text-sm text-gray-700 space-y-3">
              <div>
                <h4 className="font-semibold text-text-dark-emerald mb-1">SRI CHANDRA JEWEL CRAFTS</h4>
                <p>No:3, Badriveeraswamy Street, Park Town, Chennai, Tamil Nadu 600003.</p>
              </div>
              <div className="flex gap-3 justify-center pt-2">
                <button type="button" onClick={handleCall} className="bg-green-500 text-white p-3 rounded-full">
                  <i className="fas fa-phone" />
                </button>
                <button type="button" onClick={handleWhatsApp} className="bg-green-500 text-white p-3 rounded-full">
                  <i className="fab fa-whatsapp" />
                </button>
                <button type="button" onClick={handleEmail} className="bg-green-500 text-white p-3 rounded-full">
                  <i className="fas fa-envelope" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Social Links & Payment Methods */}
      <div className="mt-8 flex flex-col md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col items-center md:items-start gap-3 mb-6 md:mb-0">
          <p className="font-medium text-gray-700">Find Us On</p>
          <div className="flex gap-4 text-dark-blue-stem">
            <a href="https://instagram.com" target="_blank" rel="noreferrer" className="hover:text-purple-petal transition-colors">
              <i className="fab fa-instagram text-2xl" />
            </a>
            <a href="https://facebook.com" target="_blank" rel="noreferrer" className="hover:text-purple-petal transition-colors">
              <i className="fab fa-facebook text-2xl" />
            </a>
            <a href="https://linkedin.com" target="_blank" rel="noreferrer" className="hover:text-purple-petal transition-colors">
              <i className="fab fa-linkedin text-2xl" />
            </a>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 items-center justify-center md:justify-end">
          <div className="flex items-center justify-center bg-white p-3 rounded-xl shadow-sm border border-gray-200" title="Rupay">
            <img src="/icons/rupay4.png" alt="Rupay" className="w-10 h-8 sm:w-9 sm:h-9 object-contain" />
          </div>
          <div className="flex items-center justify-center bg-white p-3 rounded-xl shadow-sm border border-gray-200" title="Visa">
            <img src="/icons/visa3.png" alt="Visa" className="w-8 h-8 sm:w-9 sm:h-9 object-contain" />
          </div>
          <div className="flex items-center justify-center bg-white p-3 rounded-xl shadow-sm border border-gray-200" title="Google Pay">
            <img src="/icons/gpay.png" alt="Google Pay" className="w-8 h-8 sm:w-9 sm:h-9 object-contain" />
          </div>
          <div className="flex items-center justify-center bg-white p-3 rounded-xl shadow-sm border border-gray-200" title="PhonePe">
            <svg className="w-8 h-8 sm:w-9 sm:h-9" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" fill="#5F259F" />
              <text x="9" y="16" fontSize="10" fill="white" fontFamily="sans-serif" fontWeight="bold">
                पे
              </text>
            </svg>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div className="mt-8 pt-6 border-t border-gray-300 text-center text-sm text-gray-600">
        <p className="mt-4">&copy; {new Date().getFullYear()} SRI CHANDRA JEWEL CRAFTS. All rights reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;
