import React, { useEffect, useState } from 'react';
import { websiteAPI } from '../services/api';
import { runtimeConfig } from '../config/runtime';

const Reviews: React.FC = () => {
  const IMG_URL = runtimeConfig.imgURL.replace(/\/$/, '');
  const [storyVideos, setStoryVideos] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchStoryVideos = async () => {
    try {
      setIsLoading(true);
      const response = await websiteAPI.getStorySection();
      if (response?.success && Array.isArray(response.data)) {
        const videos = response.data
          .map((section: any) => {
            try {
              const data =
                typeof section.section_data === 'string'
                  ? JSON.parse(section.section_data || '{}')
                  : section.section_data || {};
              const items = data.items || [];
              const videoList = items.length ? items[0].videos || [] : [];
              return {
                id: section.id,
                videos: videoList,
                order_position: section.order_position || 0,
              };
            } catch {
              return null;
            }
          })
          .filter((v: any) => v && v.videos.length > 0)
          .sort((a: any, b: any) => a.order_position - b.order_position);

        setStoryVideos(videos.flatMap((v: any) => v.videos).slice(0, 4));
      }
    } catch {
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStoryVideos();
  }, []);

  const getVideoUrl = (path: string) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `${IMG_URL}${path.startsWith('/') ? '' : '/'}${path}`;
  };

  return (
    <section className="relative min-h-screen overflow-hidden bg-black pt-4">
      <div className="text-center mt-4 max-w-4xl mx-auto px-4">
        <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white mb-4">
          Golden <span className="text-green-400 italic font-serif">Expressions</span>
        </h1>
        <p className="text-xl md:text-2xl lg:text-3xl text-white/90 mb-8 leading-relaxed">
          Share your #MyGoldenStory and
          <br className="hidden sm:block" />
          win jewellery worth up to ₹15,000
        </p>
      </div>

      <div className="relative z-10 flex flex-col items-center px-4 pt-8 md:pt-16 pb-16">
        {!isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 px-4 sm:px-6 md:px-8 lg:px-0 w-full max-w-7xl mx-auto mb-8 md:mb-12">
            {storyVideos.map((video, index) => (
              <div key={index} className="rounded-xl overflow-hidden shadow-lg">
                <video className="w-full h-full object-cover rounded-xl" autoPlay muted loop playsInline>
                  <source src={getVideoUrl(video)} type="video/mp4" />
                </video>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-8 flex justify-center items-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500" />
          </div>
        )}
      </div>
    </section>
  );
};

export default Reviews;
