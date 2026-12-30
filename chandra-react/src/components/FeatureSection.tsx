import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DoAllNoAu } from '../api/auth';
import { runtimeConfig } from '../config/runtime';

const FeatureSection: React.FC = () => {
  const navigate = useNavigate();
  const [sectionData, setSectionData] = useState<any>(null);
  const [images, setImages] = useState({
    leftImage: '',
    rightImage: '',
    rightBottomImage: '',
  });
  const [categorySlugs, setCategorySlugs] = useState({
    left: 'rings',
    right: 'earrings',
    rightBottom: 'necklace',
  });

  useEffect(() => {
    const load = async () => {
      try {
        const [catRes, secRes] = await Promise.all([
          DoAllNoAu({
            action: 'get',
            table: 'category',
            where: { is_deleted: 0 },
            order_by: { id: 'ASC' },
          }).catch(() => null),
          DoAllNoAu({
            action: 'get',
            table: 'homepage_sections',
            where: { type: 'feature-section', enabled: 1 },
            order_by: { order_position: 'ASC' },
          }).catch(() => null),
        ]);

        const catMap: Record<number, string> = {};
        if (catRes?.data?.success && Array.isArray(catRes.data.data)) {
          catRes.data.data.forEach((c: any) => {
            catMap[c.id] = c.slug;
          });
        }

        const row = secRes?.data?.data?.[0];
        if (row?.section_data) {
          const parsedData =
            typeof row.section_data === 'string' ? JSON.parse(row.section_data) : row.section_data;
          setSectionData({
            title: parsedData.title || 'Featured Collections',
            subtitle: parsedData.description || 'Discover our exquisite jewelry collections crafted with precision and passion',
          });

          const firstItem = parsedData.items?.[0];
          if (firstItem) {
            setImages({
              leftImage: firstItem.leftImage || '',
              rightImage: firstItem.rightImage || '',
              rightBottomImage: firstItem.rightBottomImage || '',
            });
            setCategorySlugs({
              left: catMap[firstItem.leftImageCategory] || 'rings',
              right: catMap[firstItem.rightImageCategory] || 'earrings',
              rightBottom: catMap[firstItem.rightBottomImageCategory] || 'necklace',
            });
          }
        }
      } catch {}
    };
    load();
  }, []);

  const getImageUrl = (imagePath: string) => {
    if (!imagePath) return '';
    if (imagePath.startsWith('http')) return imagePath;
    if (imagePath.startsWith('/uploads')) return `${runtimeConfig.imgURL}${imagePath}`;
    return `${runtimeConfig.imgURL}${imagePath.startsWith('/') ? '' : '/'}${imagePath}`;
  };

  return (
    <section className="w-full mx-auto py-8">
      <div className="text-center mb-8 md:mb-12 px-1 md:px-3">
        <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-text-dark-emerald mb-4">
          {sectionData?.title || 'Featured Collections'}
        </h2>
        <p className="text-gray-600 max-w-2xl mx-auto">
          {sectionData?.subtitle ||
            'Discover our exquisite jewelry collections crafted with precision and passion'}
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-4 px-3 w-full max-w-8xl mx-auto">
        <div className="w-full lg:w-[50%]">
          <div
            onClick={() => navigate(`/products/${categorySlugs.left}`)}
            className="group relative h-full min-h-[300px] md:min-h-[600px] rounded-xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-500 bg-gray-100 cursor-pointer"
          >
            {images.leftImage && (
              <img
                src={getImageUrl(images.leftImage)}
                alt="Featured Collection Left"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
              />
            )}
          </div>
        </div>

        <div className="w-full lg:w-[50%] flex flex-col gap-4">
          <div
            onClick={() => navigate(`/products/${categorySlugs.right}`)}
            className="group relative flex-1 min-h-[188px] md:min-h-[290px] rounded-xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-500 bg-gray-100 cursor-pointer"
          >
            {images.rightImage && (
              <img
                src={getImageUrl(images.rightImage)}
                alt="Featured Collection Top Right"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
              />
            )}
          </div>
          <div
            onClick={() => navigate(`/products/${categorySlugs.rightBottom}`)}
            className="group relative flex-1 min-h-[188px] md:min-h-[290px] rounded-xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-500 bg-gray-100 cursor-pointer"
          >
            {images.rightBottomImage && (
              <img
                src={getImageUrl(images.rightBottomImage)}
                alt="Featured Collection Bottom Right"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default FeatureSection;
