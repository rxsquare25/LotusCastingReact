import React from 'react';
import Hero from '../components/Hero';
import ProductCategory from '../components/ProductCategory';
import Collection from '../components/Collection';
import CategoryHighlight from '../components/CategoryHighlight';
import FeatureSection from '../components/FeatureSection';
import Reviews from '../components/Reviews';

const HomePage: React.FC = () => {
  return (
    <div className="min-h-screen bg-white">
      <main>
        <Hero />
        <ProductCategory />
        <Collection />
        <CategoryHighlight index={0} />
        <FeatureSection />
        <CategoryHighlight index={1} />
      </main>
      <Reviews />
    </div>
  );
};

export default HomePage;
