import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DoAllNoAu } from '../../api/auth';

const SAMPLE_BLOGS: Record<string, any> = {
  '1': {
    id: 1,
    thumbnail_url:
      'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80',
    title: 'How to Choose the Best Earrings for Your Gown?',
    subtitle: 'Complete guide to pairing jewellery with evening wear',
    author_name: 'Sarah Johnson',
    content:
      "An evening gown has a quiet drama—the fabric's sweep, the subtle shimmer, and the confidence it inspires.\n\nFlowing ball gowns work beautifully with statement chandelier earrings, while sleek minimalist silhouettes pair cleanly with studs or subtle hoops.",
    created_at: new Date().toISOString(),
  },
  '2': {
    id: 2,
    thumbnail_url:
      'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80',
    title: 'The Art of Diamond Selection',
    subtitle: 'Understanding the 4Cs of diamond quality',
    author_name: 'Michael Chen',
    content:
      'Choosing the perfect diamond requires understanding the 4Cs: Cut, Color, Clarity, and Carat. Each factor plays a crucial role in determining brilliance and value.',
    created_at: new Date().toISOString(),
  },
  '3': {
    id: 3,
    thumbnail_url:
      'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80',
    title: 'Gold Care Guide',
    subtitle: 'Maintaining the brilliance of your gold jewellery',
    author_name: 'Priya Sharma',
    content:
      'Remove gold jewellery before swimming or bathing, avoid perfumes directly on pieces, and store ornaments in individual soft pouches.',
    created_at: new Date().toISOString(),
  },
};

const BlogDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [blog, setBlog] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBlog = async () => {
      if (!id) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const res = await DoAllNoAu({
          action: 'get',
          table: 'blogs',
          where: { id, is_deleted: 0 },
        });
        if (res?.data?.success && Array.isArray(res.data.data) && res.data.data.length > 0) {
          setBlog(res.data.data[0]);
        } else {
          setBlog(SAMPLE_BLOGS[id] || null);
        }
      } catch {
        setBlog(SAMPLE_BLOGS[id] || null);
      } finally {
        setLoading(false);
      }
    };
    fetchBlog();
  }, [id]);

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  const shareArticle = (platform: string) => {
    const url = window.location.href;
    const title = blog?.title || 'Chandra Jewellery Article';
    const urls: Record<string, string> = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
      twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
      linkedin: `https://www.linkedin.com/shareArticle?mini=true&url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}`,
      whatsapp: `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`,
    };
    if (urls[platform]) window.open(urls[platform], '_blank', 'noopener,noreferrer');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center py-20">
        <div className="w-12 h-12 border-4 border-gray-200 border-t-emerald-600 rounded-full animate-spin mb-4" />
        <p className="text-gray-500">Loading article...</p>
      </div>
    );
  }

  if (!blog) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center py-20 text-center px-4">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Article Not Found</h2>
        <p className="text-gray-600 mb-6">The blog article you&apos;re looking for doesn&apos;t exist.</p>
        <button
          type="button"
          onClick={() => navigate('/about/blogs')}
          className="px-6 py-3 bg-emerald-600 text-white font-semibold rounded-full hover:bg-emerald-700"
        >
          Back to Blogs
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white pb-16">
      <div className="container mx-auto px-4 py-6">
        <button
          type="button"
          onClick={() => navigate('/about/blogs')}
          className="inline-flex items-center gap-2 text-emerald-600 hover:text-emerald-700 font-semibold mb-8"
        >
          <i className="fas fa-arrow-left" />
          Back to Blogs
        </button>
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto mb-12">
          <div className="text-sm font-semibold text-emerald-600 uppercase tracking-wider mb-4">JEWELLERY GUIDE</div>
          <h1 className="text-3xl md:text-5xl font-bold text-gray-900 mb-6">{blog.title}</h1>
          <p className="text-xl text-gray-600 mb-8">{blog.subtitle || 'Expert jewellery insights and guidance'}</p>

          <div className="flex flex-wrap items-center gap-6 text-gray-500">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                <i className="fas fa-user text-emerald-600" />
              </div>
              <div>
                <div className="font-semibold text-gray-800">{blog.author_name || 'Chandra Jewellery Expert'}</div>
                <div className="text-xs">Author</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <i className="far fa-clock text-emerald-500" />
              <span>{formatDate(blog.created_at)}</span>
            </div>
          </div>
        </div>

        <div className="max-w-4xl mx-auto mb-12">
          <img
            src={
              blog.thumbnail_url ||
              'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80'
            }
            alt={blog.title}
            className="w-full h-[460px] object-cover rounded-2xl shadow-2xl"
          />
        </div>

        <div className="max-w-3xl mx-auto">
          <div className="text-gray-700 leading-relaxed text-lg space-y-6">
            {blog.content && blog.content.includes('<') ? (
              <div dangerouslySetInnerHTML={{ __html: blog.content }} />
            ) : (
              (blog.content || '')
                .split('\n\n')
                .filter(Boolean)
                .map((paragraph: string, idx: number) => (
                  <p key={idx} className="mb-4">
                    {paragraph}
                  </p>
                ))
            )}
          </div>

          <div className="mt-12 pt-8 border-t border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Share this article</h3>
              <p className="text-gray-600 text-sm">Help others discover this valuable insight</p>
            </div>
            <div className="flex items-center gap-3">
              {[
                { name: 'facebook', icon: 'fab fa-facebook-f' },
                { name: 'twitter', icon: 'fab fa-twitter' },
                { name: 'linkedin', icon: 'fab fa-linkedin-in' },
                { name: 'whatsapp', icon: 'fab fa-whatsapp' },
              ].map((platform) => (
                <button
                  key={platform.name}
                  type="button"
                  onClick={() => shareArticle(platform.name)}
                  className="w-10 h-10 rounded-full bg-gray-100 hover:bg-emerald-600 hover:text-white flex items-center justify-center transition-colors"
                >
                  <i className={platform.icon} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlogDetailPage;
