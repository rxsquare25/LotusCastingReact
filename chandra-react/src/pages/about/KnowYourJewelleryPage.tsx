import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

const GUIDE_DATA = [
  {
    id: 'diamond',
    title: 'Diamond Guide',
    subtitle: 'Understanding the 4Cs of Diamond Quality',
    icon: '💎',
    introduction:
      "Diamonds are nature's masterpiece, formed over billions of years. Understanding diamond quality through the 4Cs (Cut, Color, Clarity, Carat) ensures you make an informed choice.",
    keyPoints: [
      { title: 'Cut Quality', description: "Determines a diamond's brilliance, fire, and scintillation." },
      { title: 'Color Grading', description: 'Graded from D (colorless) to Z (light yellow/brown).' },
      { title: 'Clarity Levels', description: 'Measures internal inclusions and surface blemishes.' },
      { title: 'Carat Weight', description: 'A carat equals 200 milligrams.' },
      { title: 'Certification', description: 'Always look for GIA, IGI, or HRD certificates.' },
      { title: 'Shape & Style', description: 'Round, princess, cushion, oval, pear, emerald, and marquise.' },
    ],
    tips: [
      'Prioritize cut over carat size for maximum sparkle',
      'Choose G-J color range for best value',
      'SI clarity offers excellent value',
      'Always view diamonds under different lighting',
      'Consider lab-grown diamonds for larger sizes',
      'Invest in certification for diamonds over 0.5 carats',
    ],
    additional: {
      title1: 'Diamond Shapes Guide',
      content1: 'Round brilliant offers maximum brilliance. Princess is modern. Cushion has romantic appeal.',
      title2: 'Certification Matters',
      content2: 'Independent lab certificates protect value and guarantee diamond authenticity.',
    },
  },
  {
    id: 'jewellery',
    title: 'Jewellery Guide',
    subtitle: 'Selecting Perfect Pieces for Every Occasion',
    icon: '🔗',
    introduction:
      'From everyday elegance to special occasion statement pieces, select pieces that reflect your personal style.',
    keyPoints: [
      { title: 'Daily Wear', description: 'Simple, durable designs in 18K gold or platinum.' },
      { title: 'Special Occasions', description: 'Statement pieces: chandelier earrings, layered necklaces.' },
      { title: 'Metal Selection', description: 'Yellow, white, rose gold, and platinum options.' },
      { title: 'Face Shape Matching', description: 'Choose jewellery that complements your face shape.' },
      { title: 'Skin Tone', description: 'Match metals to your skin tone for best results.' },
      { title: 'Layering', description: 'Create personal combinations that tell your story.' },
    ],
    tips: [
      'Invest in timeless classic pieces',
      'Mix metals for contemporary looks',
      'Consider wardrobe colors when selecting',
      'Store pieces separately to prevent scratches',
      'Professional cleaning every 6 months',
      'Insurance for valuable pieces',
    ],
    collection: [
      {
        name: 'Classic Solitaire Ring',
        icon: '💍',
        tag: 'Timeless',
        description: '18K gold solitaire with brilliant cut diamond.',
        price: 'From ₹1,25,000',
      },
      {
        name: 'Pearl & Diamond Set',
        icon: '🌊',
        tag: 'Elegant',
        description: 'South Sea pearls with diamond accents.',
        price: '₹2,75,000',
      },
      {
        name: 'Modern Bracelet',
        icon: '🔷',
        tag: 'Contemporary',
        description: 'Platinum bracelet with geometric patterns.',
        price: '₹1,89,000',
      },
    ],
  },
  {
    id: 'gemstones',
    title: 'Gemstones Guide',
    subtitle: 'Discover Colored Gemstones & Their Meanings',
    icon: '✨',
    introduction: 'Colored gemstones add personality, meaning, and vibrant beauty to your collection.',
    keyPoints: [
      { title: 'Precious Stones', description: 'Ruby, Sapphire, Emerald, and Diamond.' },
      { title: 'Birthstones', description: 'Each month has a special gemstone.' },
      { title: 'Durability', description: 'Mohs hardness scale from 1-10.' },
      { title: 'Color Variations', description: 'Sapphires come in various colors.' },
      { title: 'Treatments', description: 'Most gemstones receive enhancements.' },
      { title: 'Healing Properties', description: 'Each stone has unique energies.' },
    ],
    tips: [
      'Consider gemstone hardness for daily wear',
      'Natural inclusions in emeralds add character',
      'Sapphires come in rainbow colors',
      'Protect softer stones from impacts',
      'Clean with mild soap only',
      'Store gemstones separately',
    ],
    gemstones: [
      { name: 'Ruby', color: '#E0115F', hardness: '9', bestFor: 'July birthdays' },
      { name: 'Sapphire', color: '#0F52BA', hardness: '9', bestFor: 'September birthdays' },
      { name: 'Emerald', color: '#50C878', hardness: '7.5', bestFor: 'May birthdays' },
      { name: 'Amethyst', color: '#9966CC', hardness: '7', bestFor: 'February birthdays' },
    ],
  },
  {
    id: 'gold',
    title: 'Gold Rate',
    subtitle: 'Current Prices & Investment Guide',
    icon: '📈',
    introduction: 'Gold remains one of the most trusted investments and preferred metals for jewellery.',
    rates: [
      { type: '24K Gold', purity: '99.9% Pure', value: '₹6,250/gram', change: 0.8 },
      { type: '22K Gold', purity: '91.6% Pure', value: '₹5,730/gram', change: 0.7 },
      { type: '18K Gold', purity: '75% Pure', value: '₹4,690/gram', change: 0.6 },
      { type: '14K Gold', purity: '58.3% Pure', value: '₹3,650/gram', change: 0.5 },
      { type: 'Silver', purity: '999 Fine', value: '₹85/gram', change: 0.3 },
    ],
    keyPoints: [
      { title: 'Purity Standards', description: '24K, 22K, 18K, and 14K options.' },
      { title: 'Hallmark', description: 'BIS certification guarantees purity.' },
      { title: 'Making Charges', description: 'Varies by design complexity.' },
      { title: 'Investment Benefits', description: 'Hedge against inflation.' },
      { title: 'Buying Strategies', description: 'Best times to purchase.' },
      { title: 'Selling Considerations', description: 'Maximizing resale value.' },
    ],
    tips: [
      'Check BIS hallmark before purchasing',
      'Compare making charges',
      'Keep purchase receipts',
      'Buy during festivals for discounts',
      'Consider gold ETFs for investment',
      'Store in bank lockers',
    ],
  },
  {
    id: 'treasure',
    title: 'Treasure Chest',
    subtitle: 'Exclusive Limited Edition Collections',
    icon: '🗝️',
    introduction: 'Exclusive, limited-production jewellery pieces crafted by master artisans.',
    keyPoints: [
      { title: 'Limited Production', description: 'Maximum 50 pieces worldwide.' },
      { title: 'Master Craftsmanship', description: 'Handcrafted by experienced artisans.' },
      { title: 'Full Documentation', description: 'Certificate of authenticity included.' },
      { title: 'Customization', description: 'Personalize with initials or birthstones.' },
      { title: 'Heritage Inspiration', description: 'Designs inspired by history.' },
      { title: 'Investment Value', description: 'Limited editions appreciate over time.' },
    ],
    tips: [
      'Book private appointments',
      'Customization takes 4-6 weeks',
      '50% advance for custom pieces',
      'Complimentary annual maintenance',
      'Resale value assurance',
      'Insurance appraisal provided',
    ],
    collection: [
      { name: 'Royal Necklace', icon: '👑', tag: 'Limited', description: 'Mughal-inspired design.', price: 'From ₹5,00,000' },
      { name: 'Celestial Ring', icon: '⭐', tag: 'Best Seller', description: 'Blue sapphire with diamonds.', price: '₹2,75,000' },
      { name: 'Floral Earrings', icon: '🌸', tag: 'New', description: 'Ruby flowers with emerald leaves.', price: '₹1,89,000' },
    ],
  },
  {
    id: 'glossary',
    title: 'Glossary',
    subtitle: 'Essential Jewellery Terms Explained',
    icon: '📖',
    introduction: 'Understanding terminology helps you make informed decisions and appreciate craftsmanship.',
    keyPoints: [
      { title: '4Cs', description: 'Cut, Color, Clarity, Carat grading system.' },
      { title: 'Karat vs Carat', description: 'Karat for gold purity, Carat for weight.' },
      { title: 'Hallmark', description: 'Certification mark for precious metals.' },
      { title: 'Setting Types', description: 'Prong, bezel, channel, pavé settings.' },
      { title: 'Metal Properties', description: 'Characteristics of different metals.' },
      { title: 'Gemstone Terms', description: 'Inclusions, facets, brilliance, etc.' },
    ],
    tips: [
      'Learn basic terms before purchases',
      'Ask jewellers to explain terms',
      'Understanding helps insurance claims',
      'Enhances appreciation of craftsmanship',
      'Keep reference handy when shopping',
      'Certification ensures authenticity',
    ],
    terms: [
      { term: 'Alloy', definition: 'Mixture of metals for strength and color.' },
      { term: 'Bail', definition: 'Connector between pendant and chain.' },
      { term: 'Meenakari', definition: 'Traditional Indian enamelling technique.' },
      { term: 'Solitaire', definition: 'Single gemstone set in jewellery.' },
      { term: 'Tension Setting', definition: 'Gemstone appears to float.' },
      { term: 'Pavé Setting', definition: 'Small stones set closely together.' },
    ],
  },
];

const KnowYourJewelleryPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeGuideId, setActiveGuideId] = useState<string | null>(searchParams.get('guide'));

  useEffect(() => {
    const q = searchParams.get('guide');
    if (q) setActiveGuideId(q);
  }, [searchParams]);

  const activeGuide = GUIDE_DATA.find((g) => g.id === activeGuideId) || null;

  const selectGuide = (id: string) => {
    setActiveGuideId(id);
    setSearchParams({ guide: id });
  };

  const clearGuide = () => {
    setActiveGuideId(null);
    setSearchParams({});
  };

  return (
    <div className="min-h-screen bg-white text-gray-900">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white border-b border-emerald-200 px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex items-center text-emerald-700 hover:text-emerald-900 transition-colors"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span className="hidden sm:inline">Back</span>
          </button>
          <h1 className="text-lg sm:text-xl font-bold text-emerald-900">Know Your Jewellery</h1>
          <div className="w-10" />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <p className="text-center text-emerald-700 mb-6 text-sm sm:text-base">
          Your comprehensive guide to jewellery knowledge, selection, and care
        </p>

        {/* Guide Navigation */}
        <div className="mb-8 flex overflow-x-auto pb-4 gap-3 scrollbar-hide">
          {GUIDE_DATA.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => selectGuide(item.id)}
              className={`flex-shrink-0 bg-white border-2 px-4 py-3 rounded-lg transition-all duration-200 flex items-center gap-2 ${
                activeGuideId === item.id
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                  : 'border-emerald-200 hover:border-emerald-400 text-emerald-900'
              }`}
            >
              <span className="text-xl">{item.icon}</span>
              <span className="font-semibold whitespace-nowrap">{item.title}</span>
            </button>
          ))}
        </div>

        {/* Active Guide */}
        {activeGuide ? (
          <div className="bg-white rounded-xl border border-emerald-200 shadow-sm">
            <div className="border-b border-emerald-100 p-4 sm:p-6 flex justify-between items-start">
              <div className="pr-4">
                <h2 className="text-xl sm:text-2xl font-bold text-emerald-900 mb-1">{activeGuide.title}</h2>
                <p className="text-emerald-700 text-sm sm:text-base">{activeGuide.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={clearGuide}
                className="flex-shrink-0 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 rounded-full w-8 h-8 flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-6">
              <div className="bg-emerald-50 rounded-lg p-4 border-l-4 border-emerald-500">
                <p className="text-emerald-800 leading-relaxed text-sm sm:text-base">{activeGuide.introduction}</p>
              </div>

              {activeGuide.keyPoints && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-emerald-900">Key Points</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {activeGuide.keyPoints.map((point, index) => (
                      <div key={index} className="bg-white border border-emerald-200 rounded-lg p-4">
                        <div className="flex items-start mb-3">
                          <div className="bg-emerald-100 text-emerald-700 rounded-md p-2 mr-3 font-bold">
                            {index + 1}
                          </div>
                          <h4 className="font-bold text-emerald-900 text-base">{point.title}</h4>
                        </div>
                        <p className="text-gray-700 text-sm">{point.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeGuide.rates && (
                <div className="bg-white border border-emerald-200 rounded-lg p-4">
                  <h4 className="text-lg font-bold text-emerald-900 mb-4">Current Gold Rates (per gram)</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[400px]">
                      <thead className="bg-emerald-100">
                        <tr>
                          <th className="p-3 text-left font-semibold text-emerald-900 text-sm">Type</th>
                          <th className="p-3 text-left font-semibold text-emerald-900 text-sm">Purity</th>
                          <th className="p-3 text-left font-semibold text-emerald-900 text-sm">Rate</th>
                          <th className="p-3 text-left font-semibold text-emerald-900 text-sm">Change</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeGuide.rates.map((rate) => (
                          <tr key={rate.type} className="border-b border-emerald-100 hover:bg-emerald-50">
                            <td className="p-3 font-medium text-sm">{rate.type}</td>
                            <td className="p-3 text-gray-600 text-sm">{rate.purity}</td>
                            <td className="p-3 font-bold text-emerald-700 text-sm">{rate.value}</td>
                            <td className="p-3">
                              <span
                                className={`font-semibold text-sm ${
                                  rate.change >= 0 ? 'text-emerald-600' : 'text-red-600'
                                }`}
                              >
                                {rate.change >= 0 ? '↗ +' : '↘ '}
                                {rate.change}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeGuide.collection && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-emerald-900">Collection Items</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {activeGuide.collection.map((item) => (
                      <div key={item.name} className="bg-white border border-emerald-200 rounded-lg overflow-hidden">
                        <div className="bg-emerald-50 h-32 flex items-center justify-center text-5xl">{item.icon}</div>
                        <div className="p-4">
                          <div className="flex justify-between items-start mb-3">
                            <h4 className="font-bold text-emerald-900 text-base">{item.name}</h4>
                            <span className="bg-emerald-100 text-emerald-900 text-xs px-2 py-1 rounded font-semibold">
                              {item.tag}
                            </span>
                          </div>
                          <p className="text-gray-700 text-sm mb-3">{item.description}</p>
                          <div className="flex justify-between items-center">
                            <span className="text-emerald-700 font-bold text-sm">{item.price}</span>
                            <button
                              type="button"
                              onClick={() => navigate('/products')}
                              className="bg-emerald-100 hover:bg-emerald-200 text-emerald-900 px-3 py-1.5 rounded text-sm"
                            >
                              View Details
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeGuide.gemstones && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-emerald-900">Popular Gemstones</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {activeGuide.gemstones.map((gem) => (
                      <div key={gem.name} className="bg-white border border-emerald-200 rounded-lg p-4 text-center">
                        <div
                          className="w-12 h-12 rounded-full mx-auto mb-3 flex items-center justify-center"
                          style={{ backgroundColor: gem.color }}
                        >
                          <span className="text-white text-xl">💎</span>
                        </div>
                        <h5 className="font-bold text-emerald-900 text-sm mb-1">{gem.name}</h5>
                        <p className="text-gray-600 text-xs mb-1">
                          <strong>Hardness:</strong> {gem.hardness}/10
                        </p>
                        <p className="text-gray-600 text-xs">
                          <strong>Best for:</strong> {gem.bestFor}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeGuide.terms && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-emerald-900">Key Terms</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {activeGuide.terms.map((t) => (
                      <div key={t.term} className="bg-white border border-emerald-200 rounded-lg p-4">
                        <h5 className="font-bold text-emerald-900 text-base mb-2">{t.term}</h5>
                        <p className="text-gray-700 text-sm">{t.definition}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeGuide.tips && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-5">
                  <h4 className="text-lg font-bold text-emerald-900 mb-4">Expert Tips &amp; Recommendations</h4>
                  <ul className="space-y-3">
                    {activeGuide.tips.map((tip, idx) => (
                      <li key={idx} className="flex items-start">
                        <span className="text-emerald-600 mr-2">✓</span>
                        <span className="text-gray-700 text-sm">{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="text-center py-12 sm:py-16">
            <div className="text-6xl mb-6">💎</div>
            <h2 className="text-xl sm:text-2xl font-bold text-emerald-900 mb-4">Select a Guide to Begin</h2>
            <p className="text-emerald-700 max-w-md mx-auto text-sm sm:text-base">
              Click on any of the guide buttons above to learn more about diamonds, jewellery, gemstones, gold rates,
              exclusive collections, and jewellery terminology.
            </p>
          </div>
        )}

        {/* CTA */}
        <div className="mt-8 sm:mt-12 text-center bg-emerald-50 border border-emerald-200 rounded-lg p-6 sm:p-8">
          <h3 className="text-lg sm:text-xl font-bold text-emerald-900 mb-3">Ready to Explore Our Collection?</h3>
          <p className="text-emerald-700 mb-4 max-w-md mx-auto text-sm sm:text-base">
            Now that you know more about jewellery, discover our exquisite collection crafted with passion and
            precision.
          </p>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 px-6 rounded-lg transition text-sm sm:text-base"
          >
            Browse Our Jewellery Collection
          </button>
        </div>
      </div>
    </div>
  );
};

export default KnowYourJewelleryPage;
