import React from 'react';
import { useNavigate } from 'react-router-dom';

const CATEGORIES = [
  { id: 1, name: 'Adaa', image: '/CategoryCollection/1.jpg', textColor: 'text-white', slug: 'adaa' },
  { id: 2, name: 'EN VOGUE', image: '/CategoryCollection/2.jpg', textColor: 'text-amber-300', slug: 'en-vogue' },
  { id: 3, name: 'Classic', image: '/CategoryCollection/3.jpg', textColor: 'text-white', slug: 'classic' },
  { id: 4, name: 'Contemporary', image: '/CategoryCollection/4.jpg', textColor: 'text-white', slug: 'contemporary' },
  { id: 5, name: 'Elegant', image: '/CategoryCollection/5.jpg', textColor: 'text-white', slug: 'elegant' },
  { id: 6, name: 'Heritage', image: '/CategoryCollection/6.jpg', textColor: 'text-white', slug: 'heritage' },
  { id: 7, name: 'Modern', image: '/CategoryCollection/7.jpg', textColor: 'text-white', slug: 'modern' },
  { id: 8, name: 'Luxury', image: '/CategoryCollection/8.jpg', textColor: 'text-white', slug: 'luxury' },
  { id: 9, name: 'Premium', image: '/CategoryCollection/9.jpg', textColor: 'text-white', slug: 'premium' },
  { id: 10, name: 'Designer', image: '/CategoryCollection/10.jpg', textColor: 'text-white', slug: 'designer' },
  { id: 11, name: 'Signature', image: '/CategoryCollection/11.jpg', textColor: 'text-white', slug: 'signature' },
];

const CategoryCollectionPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="w-full bg-white py-8 px-4">
      <div className="max-w-[1400px] mx-auto">
        {/* Desktop / Tablet Grid */}
        <div className="hidden md:grid grid-cols-3 gap-6 lg:gap-8">
          <div
            onClick={() => navigate(`/products/${CATEGORIES[0].slug}`)}
            className="col-span-2 relative h-[280px] lg:h-[300px] rounded-[24px] overflow-hidden cursor-pointer bg-cover bg-center group"
            style={{ backgroundImage: `url(${CATEGORIES[0].image})` }}
          >
            <div className="absolute inset-0 bg-gradient-to-b from-black/10 to-black/30 group-hover:from-black/20 group-hover:to-black/40 transition" />
            <h2
              className={`relative z-10 p-6 text-3xl font-light tracking-wider font-serif ${CATEGORIES[0].textColor}`}
            >
              {CATEGORIES[0].name}
            </h2>
          </div>

          <div
            onClick={() => navigate(`/products/${CATEGORIES[1].slug}`)}
            className="col-span-1 relative h-[280px] lg:h-[300px] rounded-[24px] overflow-hidden cursor-pointer bg-cover bg-center group"
            style={{ backgroundImage: `url(${CATEGORIES[1].image})` }}
          >
            <div className="absolute inset-0 bg-gradient-to-b from-black/10 to-black/30 group-hover:from-black/20 group-hover:to-black/40 transition" />
            <h2
              className={`relative z-10 p-6 text-3xl font-light tracking-wider font-serif ${CATEGORIES[1].textColor}`}
            >
              {CATEGORIES[1].name}
            </h2>
          </div>

          {CATEGORIES.slice(2).map((category) => (
            <div
              key={category.id}
              onClick={() => navigate(`/products/${category.slug}`)}
              className="relative h-[400px] lg:h-[450px] rounded-[24px] overflow-hidden cursor-pointer bg-cover bg-center group"
              style={{ backgroundImage: `url(${category.image})` }}
            >
              <div className="absolute inset-0 bg-gradient-to-b from-black/10 to-black/30 group-hover:from-black/20 group-hover:to-black/40 transition" />
              <h2
                className={`relative z-10 p-6 text-3xl font-light tracking-wider font-serif ${category.textColor}`}
              >
                {category.name}
              </h2>
            </div>
          ))}
        </div>

        {/* Mobile View */}
        <div className="flex flex-col gap-4 md:hidden">
          {CATEGORIES.map((category) => (
            <div
              key={category.id}
              onClick={() => navigate(`/products/${category.slug}`)}
              className="relative h-[320px] rounded-[24px] overflow-hidden cursor-pointer bg-cover bg-center active:scale-[0.98] transition-transform"
              style={{ backgroundImage: `url(${category.image})` }}
            >
              <div className="absolute inset-0 bg-gradient-to-b from-black/10 to-black/30" />
              <h2
                className={`relative z-10 p-6 text-3xl font-light tracking-wider font-serif ${category.textColor}`}
              >
                {category.name}
              </h2>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CategoryCollectionPage;
