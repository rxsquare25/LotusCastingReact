import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DoAllNoAu } from '../../api/auth';

interface FaqItem {
  id: number;
  question: string;
  answer: string;
  category: string;
  created_at?: string;
  updated_at?: string;
}

const SAMPLE_FAQS: FaqItem[] = [
  {
    id: 1,
    question: 'What services do you offer?',
    answer:
      'We offer three main services: 1) Computerized X-Ray testing for gold, silver, and platinum, 2) CAD/CAM casting services for jewelry manufacturing, and 3) Complete jewelry manufacturing including diamond setting for gold and diamond ornaments.',
    category: 'general',
  },
  {
    id: 2,
    question: 'How accurate is your gold testing?',
    answer:
      'Our computerized X-Ray testing provides highly accurate results with precision up to 99.9%. The equipment is regularly calibrated and maintained to ensure consistent accuracy for all testing.',
    category: 'testing',
  },
  {
    id: 3,
    question: 'What CAD/CAM services do you offer?',
    answer:
      'We offer complete CAD (Computer-Aided Design) and CAM (Computer-Aided Manufacturing) services including 3D modeling of jewelry designs, creating precise wax models, and casting in gold or silver with exceptional detail and accuracy.',
    category: 'casting',
  },
];

const formatCategoryName = (category: string) => {
  if (category === 'all') return 'All Categories';
  return category
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

const getCategoryIcon = (category: string) => {
  const iconMap: Record<string, string> = {
    general: 'fas fa-info-circle',
    testing: 'fas fa-flask',
    casting: 'fas fa-industry',
    manufacturing: 'fas fa-gem',
    pricing: 'fas fa-rupee-sign',
    timeline: 'fas fa-clock',
    quality: 'fas fa-award',
    materials: 'fas fa-gem',
    process: 'fas fa-cogs',
    maintenance: 'fas fa-tools',
    all: 'fas fa-layer-group',
  };
  return iconMap[category?.toLowerCase()] || 'fas fa-question-circle';
};

const FaqPage: React.FC = () => {
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [openIds, setOpenIds] = useState<number[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    const fetchFAQs = async () => {
      setLoading(true);
      try {
        const res = await DoAllNoAu({
          action: 'get',
          table: 'faq',
          where: { is_deleted: 0 },
        });
        if (res?.data?.success && Array.isArray(res.data.data) && res.data.data.length > 0) {
          setFaqs(res.data.data);
          setOpenIds([res.data.data[0].id]);
        } else {
          setFaqs(SAMPLE_FAQS);
          setOpenIds([SAMPLE_FAQS[0].id]);
        }
      } catch {
        setFaqs(SAMPLE_FAQS);
        setOpenIds([SAMPLE_FAQS[0].id]);
      } finally {
        setLoading(false);
      }
    };
    fetchFAQs();
  }, []);

  const uniqueCategories = useMemo(
    () => [...new Set(faqs.map((f) => f.category).filter((c) => c && c.trim() !== ''))],
    [faqs]
  );

  const filteredAll = useMemo(() => {
    let list = faqs;
    if (activeCategory !== 'all') {
      list = list.filter((f) => f.category === activeCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (f) => f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q)
      );
    }
    return list;
  }, [faqs, activeCategory, searchQuery]);

  const paginatedFaqs = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredAll.slice(start, start + itemsPerPage);
  }, [filteredAll, currentPage]);

  const toggleFaq = (id: number) => {
    setOpenIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const selectCategory = (cat: string) => {
    setActiveCategory(cat);
    setCurrentPage(1);
    setOpenIds([]);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero */}
      <section className="bg-gradient-to-r from-green-50 to-white py-12">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center mb-10">
            <h1 className="font-serif text-4xl md:text-5xl font-bold text-gray-800 mb-4">
              Frequently Asked <span className="text-green-700">Questions</span>
            </h1>
            <p className="text-gray-600 text-lg max-w-3xl mx-auto">
              Find answers to common questions about our jewelry testing, casting, and manufacturing services.
            </p>
          </div>

          <div className="max-w-2xl mx-auto mb-6">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search for answers..."
                className="w-full px-6 py-4 pl-12 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-500 shadow-sm"
              />
              <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            </div>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="py-20 text-center">
          <div className="inline-block w-12 h-12 border-4 border-gray-200 border-t-green-600 rounded-full animate-spin mb-4" />
          <p className="text-gray-500">Loading FAQs...</p>
        </div>
      ) : (
        <section className="py-16 bg-white">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
              {/* Categories Sidebar */}
              <div className="lg:col-span-1">
                <div className="sticky top-28 space-y-8">
                  <div className="bg-green-50 p-6 rounded-xl border border-green-100">
                    <h3 className="text-xl font-bold text-gray-800 mb-4">FAQ Categories</h3>
                    <div className="space-y-2">
                      {uniqueCategories.map((category) => (
                        <button
                          key={category}
                          type="button"
                          onClick={() => selectCategory(category)}
                          className={`w-full text-left px-4 py-3 rounded-lg transition-all flex items-center justify-between ${
                            activeCategory === category
                              ? 'bg-green-700 text-white shadow-md'
                              : 'text-gray-700 hover:bg-green-100'
                          }`}
                        >
                          <div className="flex items-center">
                            <i className={`${getCategoryIcon(category)} mr-3`} />
                            <span className="font-medium">{formatCategoryName(category)}</span>
                          </div>
                          <span className="text-xs bg-green-200 text-green-800 px-2 py-0.5 rounded-full">
                            {faqs.filter((f) => f.category === category).length}
                          </span>
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() => selectCategory('all')}
                        className={`w-full text-left px-4 py-3 rounded-lg transition-all flex items-center justify-between mt-4 ${
                          activeCategory === 'all'
                            ? 'bg-green-700 text-white shadow-md'
                            : 'text-gray-700 hover:bg-green-100'
                        }`}
                      >
                        <div className="flex items-center">
                          <i className="fas fa-layer-group mr-3" />
                          <span className="font-medium">All Categories</span>
                        </div>
                        <span className="text-xs bg-green-200 text-green-800 px-2 py-0.5 rounded-full">
                          {faqs.length}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Quick Contact Card */}
                  <div className="bg-gradient-to-br from-green-700 to-emerald-800 text-white p-6 rounded-xl shadow-lg">
                    <div className="flex items-center mb-4">
                      <div className="bg-white/20 p-3 rounded-lg mr-4">
                        <i className="fas fa-phone text-xl" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold">Need More Help?</h3>
                        <p className="text-green-100 text-sm">Contact us directly</p>
                      </div>
                    </div>

                    <Link
                      to="/about/contactus"
                      className="block w-full bg-white text-green-700 hover:bg-green-50 font-bold py-3 px-4 rounded-lg text-center transition shadow-md"
                    >
                      <i className="fas fa-envelope mr-2" />
                      Contact Us
                    </Link>

                    <div className="text-center pt-4 mt-4 border-t border-green-600/30">
                      <p className="text-lg font-bold mb-1">9841023858</p>
                      <p className="text-xs text-green-200">One Contact for All Services</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* FAQ Items */}
              <div className="lg:col-span-2">
                <div className="mb-8">
                  <h2 className="text-2xl font-bold text-gray-800 mb-2 flex items-center">
                    <i className={`${getCategoryIcon(activeCategory)} mr-3 text-green-700`} />
                    {activeCategory === 'all' ? 'All FAQs' : formatCategoryName(activeCategory)}
                    <span className="ml-3 text-sm font-normal text-gray-500">({filteredAll.length} questions)</span>
                  </h2>
                </div>

                {paginatedFaqs.length > 0 ? (
                  <div className="space-y-4">
                    {paginatedFaqs.map((faq) => {
                      const isOpen = openIds.includes(faq.id);
                      return (
                        <div
                          key={faq.id}
                          className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-200 hover:border-green-300 transition-all"
                        >
                          <button
                            type="button"
                            onClick={() => toggleFaq(faq.id)}
                            className="w-full text-left p-6 flex justify-between items-center hover:bg-green-50 transition-colors"
                          >
                            <div className="flex-1 pr-4">
                              <div className="flex items-start">
                                <span className="text-green-700 mr-3 mt-1">
                                  <i className="fas fa-question-circle" />
                                </span>
                                <h3 className="text-lg font-bold text-gray-800">{faq.question}</h3>
                              </div>
                              <div className="mt-2 flex items-center text-sm text-gray-500">
                                <span className="bg-green-100 text-green-800 px-3 py-0.5 rounded-full text-xs font-medium mr-3">
                                  {formatCategoryName(faq.category)}
                                </span>
                              </div>
                            </div>
                            <i className={`fas ${isOpen ? 'fa-chevron-up' : 'fa-chevron-down'} text-green-700`} />
                          </button>

                          {isOpen && (
                            <div className="p-6 border-t border-gray-200 bg-green-50/40">
                              <p className="text-gray-600 leading-relaxed whitespace-pre-line">{faq.answer}</p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <h3 className="text-xl font-bold text-gray-800 mb-2">No FAQs Found</h3>
                    <p className="text-gray-500 mb-6">No FAQs match your search query.</p>
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="bg-green-700 text-white font-bold py-2 px-6 rounded-lg"
                      >
                        Clear Search
                      </button>
                    )}
                  </div>
                )}

                {filteredAll.length > itemsPerPage && (
                  <div className="mt-8 flex justify-between items-center border-t pt-6">
                    <button
                      type="button"
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="px-4 py-2 border rounded-lg disabled:opacity-50"
                    >
                      Previous
                    </button>
                    <span className="text-sm text-gray-600">
                      Page {currentPage} of {Math.ceil(filteredAll.length / itemsPerPage)}
                    </span>
                    <button
                      type="button"
                      disabled={currentPage * itemsPerPage >= filteredAll.length}
                      onClick={() => setCurrentPage((p) => p + 1)}
                      className="px-4 py-2 border rounded-lg disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default FaqPage;
