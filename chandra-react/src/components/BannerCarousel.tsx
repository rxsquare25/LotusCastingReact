import React, { useEffect, useState } from 'react';

export interface BannerSlide {
  id: string | number;
  title?: string;
  subtitle?: string;
  description?: string;
  image?: string;
  video?: string;
  type?: 'image' | 'video';
  buttonText?: string;
  buttonLink?: string;
  selectedCategory?: number | null;
  redirectToCategory?: boolean;
  productId?: number | string | null;
  categoryUrl?: string | null;
}

interface BannerCarouselProps {
  slides: BannerSlide[];
  autoPlayInterval?: number;
  showNavigation?: boolean;
  showDots?: boolean;
  containerHeight?: string;
  onImageClick?: (slide: BannerSlide) => void;
}

const BannerCarousel: React.FC<BannerCarouselProps> = ({
  slides,
  autoPlayInterval = 4000,
  showNavigation = true,
  showDots = true,
  containerHeight = '480px',
  onImageClick,
}) => {
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    if (!slides.length || slides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, autoPlayInterval);
    return () => clearInterval(timer);
  }, [slides.length, autoPlayInterval]);

  if (!slides.length) return null;

  const active = slides[currentSlide] || slides[0];

  return (
    <section className="relative overflow-hidden w-full" style={{ height: containerHeight }}>
      <div
        className="w-full h-full relative cursor-pointer"
        onClick={() => onImageClick && onImageClick(active)}
      >
        {active.type === 'video' && active.video ? (
          <video autoPlay muted loop playsInline className="w-full h-full object-cover">
            <source src={active.video} type="video/mp4" />
          </video>
        ) : (
          <img
            src={active.image}
            alt={active.title || 'Banner'}
            className="w-full h-full object-cover object-center"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
      </div>

      {showNavigation && slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
            }}
            className="absolute left-3 md:left-6 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white rounded-full p-2 shadow transition z-20"
            aria-label="Previous slide"
          >
            <svg className="w-5 h-5 text-gray-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setCurrentSlide((prev) => (prev + 1) % slides.length);
            }}
            className="absolute right-3 md:right-6 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white rounded-full p-2 shadow transition z-20"
            aria-label="Next slide"
          >
            <svg className="w-5 h-5 text-gray-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </>
      )}

      {showDots && slides.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-20">
          {slides.map((s, idx) => (
            <button
              key={s.id || idx}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setCurrentSlide(idx);
              }}
              className={`w-2.5 h-2.5 rounded-full transition-all ${
                currentSlide === idx ? 'bg-green-600 scale-110' : 'bg-white/60'
              }`}
              aria-label={`Go to slide ${idx + 1}`}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export default BannerCarousel;
