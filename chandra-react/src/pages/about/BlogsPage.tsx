import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DoAllNoAu } from '../../api/auth';

interface BlogPost {
  id: number;
  thumbnail_url?: string;
  title: string;
  subtitle?: string;
  author_name?: string;
  content?: string;
  created_at?: string;
}

const SAMPLE_BLOGS: BlogPost[] = [
  {
    id: 1,
    thumbnail_url:
      'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80',
    title: 'How to Choose the Best Earrings for Your Gown?',
    subtitle: 'Complete guide to pairing jewellery with evening wear',
    author_name: 'Sarah Johnson',
    content:
      "An evening gown has a quiet drama—the fabric's sweep, the subtle shimmer, and the confidence it inspires. The right jewellery enhances this effect.",
    created_at: new Date().toISOString(),
  },
  {
    id: 2,
    thumbnail_url:
      'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80',
    title: 'The Art of Diamond Selection',
    subtitle: 'Understanding the 4Cs of diamond quality',
    author_name: 'Michael Chen',
    content:
      'Choosing the perfect diamond requires understanding the 4Cs: Cut, Color, Clarity, and Carat.',
    created_at: new Date().toISOString(),
  },
  {
    id: 3,
    thumbnail_url:
      'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80',
    title: 'Gold Care Guide',
    subtitle: 'Maintaining the brilliance of your gold jewellery',
    author_name: 'Priya Sharma',
    content:
      "Gold jewellery requires proper care to maintain its shine and prevent damage. Learn the do's and don'ts of gold jewellery maintenance.",
    created_at: new Date().toISOString(),
  },
];

const formatDate = (dateString?: string) => {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const BlogsPage: React.FC = () => {
  const navigate = useNavigate();
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBlogs = async () => {
      setLoading(true);
      try {
        const res = await DoAllNoAu({
          action: 'get',
          table: 'blogs',
          where: { is_deleted: 0 },
        });
        if (res?.data?.success && Array.isArray(res.data.data) && res.data.data.length > 0) {
          setBlogs(res.data.data);
        } else {
          setBlogs(SAMPLE_BLOGS);
        }
      } catch {
        setBlogs(SAMPLE_BLOGS);
      } finally {
        setLoading(false);
      }
    };
    fetchBlogs();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      {/* Hero */}
      <section className="py-16 md:py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white px-6 py-3 rounded-full shadow-lg">
              <i className="fas fa-gem text-sm" />
              <span className="text-sm font-semibold tracking-wider">JEWELLERY INSIGHTS</span>
            </div>

            <h1 className="text-4xl md:text-5xl lg:text-6xl font-light leading-tight">
              <span className="block">Elevate Your</span>
              <span className="block font-bold text-emerald-600">Style Journey</span>
            </h1>

            <p className="text-lg text-gray-600 leading-relaxed max-w-2xl">
              Discover expert tips, trends, and timeless advice from Chandra Jewellery&apos;s master craftsmen and style
              consultants.
            </p>

            <div className="flex flex-wrap gap-8 pt-2">
              <div>
                <div className="text-3xl font-bold text-emerald-600">500+</div>
                <div className="text-sm font-semibold text-gray-500 uppercase">Articles</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-emerald-600">10+</div>
                <div className="text-sm font-semibold text-gray-500 uppercase">Years</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-emerald-600">50+</div>
                <div className="text-sm font-semibold text-gray-500 uppercase">Experts</div>
              </div>
            </div>
          </div>

          <div className="relative rounded-3xl overflow-hidden shadow-2xl">
            <img
              src="https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
              alt="Elegant Jewellery"
              className="w-full h-[460px] object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end p-8">
              <div className="text-white">
                <div className="text-2xl md:text-3xl font-bold mb-2">10 Years of Crafting Timeless Elegance</div>
                <div className="text-emerald-300 font-medium">Expert Insights Since 2013</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Blog List */}
      <section className="py-16 bg-white/70">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-sm font-semibold text-emerald-600 uppercase tracking-wider">LATEST ARTICLES</span>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-light mt-2 mb-4">
              Discover <span className="font-bold text-emerald-600">Our Blogs</span>
            </h2>
            <p className="text-gray-600 text-lg">Expert advice, trends, and insights from jewellery masters</p>
          </div>

          {loading ? (
            <div className="text-center py-20">
              <div className="inline-block w-12 h-12 border-4 border-gray-200 border-t-emerald-600 rounded-full animate-spin mb-4" />
              <p className="text-gray-500">Loading articles...</p>
            </div>
          ) : blogs.length === 0 ? (
            <div className="text-center py-20 text-gray-500">No Articles Yet</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {blogs.map((blog) => (
                <article
                  key={blog.id}
                  onClick={() => navigate(`/about/blog/${blog.id}`)}
                  className="group bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 cursor-pointer"
                >
                  <div className="relative h-64 overflow-hidden">
                    <img
                      src={
                        blog.thumbnail_url ||
                        'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80'
                      }
                      alt={blog.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    <div className="absolute top-4 left-4 bg-emerald-600 text-white px-4 py-1.5 rounded-full text-sm font-semibold">
                      Jewellery Guide
                    </div>
                  </div>

                  <div className="p-6">
                    <div className="flex items-center gap-4 text-sm text-gray-500 mb-3">
                      <div className="flex items-center gap-2">
                        <i className="fas fa-user text-emerald-500" />
                        <span>{blog.author_name || 'Chandra Expert'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <i className="far fa-clock text-emerald-500" />
                        <span>{formatDate(blog.created_at)}</span>
                      </div>
                    </div>

                    <h3 className="text-xl font-bold text-gray-800 mb-3 group-hover:text-emerald-600 transition-colors line-clamp-2">
                      {blog.title}
                    </h3>

                    <p className="text-gray-600 mb-6 line-clamp-3">
                      {blog.subtitle || `${(blog.content || '').slice(0, 120)}...`}
                    </p>

                    <div className="flex items-center justify-between pt-4 border-t border-gray-100 text-emerald-600 font-semibold">
                      <span>Read More →</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default BlogsPage;
