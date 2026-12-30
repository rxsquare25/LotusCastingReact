import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const services = [
  {
    label: 'ONE OF A KIND',
    title: 'Silver Jewellery',
    buttonText: 'Shop Now',
    terms: 'Terms & Conditions Apply',
    gradient: 'linear-gradient(135deg, #2d7a6e 0%, #4a9b8e 100%)',
  },
  {
    label: 'GOLD EXCHANGE PROGRAM',
    title: '0% Deduction on exchange value',
    buttonText: 'Calculate Gold Value',
    terms: 'Terms & Conditions Apply',
    gradient: 'linear-gradient(135deg, #b8941e 0%, #d4af37 50%, #f0e68c 100%)',
  },
  {
    label: 'INVEST WITH E-GOLD',
    title: 'You can invest & redeem anytime',
    buttonText: 'Buy Digital Gold',
    terms: 'Terms & Conditions Apply',
    gradient: 'linear-gradient(135deg, #9eb23b 0%, #c6d446 100%)',
  },
  {
    label: 'CHANDRA TREASURE CHEST',
    title: 'Get 10th instalment FREE',
    buttonText: 'Enrol Now',
    terms: 'Terms & Conditions Apply',
    gradient: 'linear-gradient(135deg, #4a148c 0%, #7b1fa2 100%)',
  },
];

const OtherService: React.FC = () => {
  const navigate = useNavigate();
  const [currentIndex, setCurrentIndex] = useState(0);

  return (
    <section className="max-w-7xl mx-auto px-4 my-10">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {services.slice(currentIndex, currentIndex + 2).map((service, idx) => (
          <div
            key={idx}
            className="rounded-2xl p-6 md:p-8 shadow-lg flex flex-col justify-between text-white min-h-[200px]"
            style={{ background: service.gradient }}
          >
            <div>
              <p className="text-xs font-semibold tracking-wider text-white/90 mb-2 uppercase">
                {service.label}
              </p>
              <h3 className="text-xl md:text-2xl font-semibold mb-4">{service.title}</h3>
            </div>
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => navigate('/products')}
                className="bg-white text-gray-800 px-5 py-2.5 rounded-lg text-sm font-semibold hover:shadow-xl transition"
              >
                {service.buttonText}
              </button>
              <span className="text-xs text-white/80">{service.terms}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="flex justify-center gap-2 mt-4">
        {[0, 2].map((startIdx) => (
          <button
            key={startIdx}
            type="button"
            onClick={() => setCurrentIndex(startIdx)}
            className={`h-2.5 rounded-full transition-all ${
              currentIndex === startIdx ? 'w-8 bg-purple-900' : 'w-2.5 bg-gray-300'
            }`}
            aria-label={`Slide ${startIdx}`}
          />
        ))}
      </div>
    </section>
  );
};

export default OtherService;
