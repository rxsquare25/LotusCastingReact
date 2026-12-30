import React from 'react';
import Topbar from '../components/Topbar';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

const DefaultLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="min-h-screen flex flex-col bg-white text-gray-900">
      <Topbar />
      <Navbar />
      <main className="flex-1 min-h-screen">{children}</main>
      <Footer />
    </div>
  );
};

export default DefaultLayout;
