import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const STATISTICS = [
  { value: '1996', label: 'Year Founded' },
  { value: '28+', label: 'Years of Excellence' },
  { value: 'B2B & Retail', label: 'Business Model' },
  { value: 'All India', label: 'Presence' },
];

const FEATURES = [
  { icon: 'fas fa-award', title: '28 Years of Trust', desc: 'Established in 1996 by A. Gajendiran' },
  { icon: 'fas fa-handshake', title: 'Wholesale Excellence', desc: 'Quality jewellery at wholesale prices' },
  { icon: 'fas fa-laptop', title: 'Digital Presence', desc: 'Now available as LOTUSJEWELS.IN' },
  { icon: 'fas fa-cogs', title: 'Tech Sharing', desc: 'CAD CAM services for B2B partners' },
];

const VALUES = [
  {
    title: 'Craftsmanship',
    icon: 'fas fa-hammer',
    description: 'Built on timeless traditions of expert craftsmanship and attention to detail',
  },
  {
    title: 'Trust',
    icon: 'fas fa-handshake',
    description: '28 years of building trust with wholesale partners and now retail customers',
  },
  {
    title: 'Quality',
    icon: 'fas fa-gem',
    description: 'Exceptional quality in gold, silver, diamond, and platinum ornaments',
  },
  {
    title: 'Innovation',
    icon: 'fas fa-lightbulb',
    description: 'Combining tradition with trend through our design philosophy',
  },
  {
    title: 'Accessibility',
    icon: 'fas fa-tag',
    description: 'Wholesale prices for retail customers without compromising quality',
  },
  {
    title: 'Community',
    icon: 'fas fa-users',
    description: 'Supporting the industry through technology sharing and partnerships',
  },
];

const FLOATING_ICONS = ['fas fa-gem', 'fas fa-crown', 'fas fa-ring', 'fas fa-star'];

const OurStoryPage: React.FC = () => {
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-white overflow-hidden">
      {/* Background Blobs */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-20 left-10 w-64 h-64 bg-emerald-50 rounded-full opacity-20 blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-emerald-100 rounded-full opacity-20 blur-3xl" />
      </div>

      {/* Hero Section */}
      <section className="relative min-h-[85vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-7xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 bg-emerald-50 px-6 py-3 rounded-full mb-8 border border-emerald-100">
            <i className="fas fa-gem text-emerald-700" />
            <span className="text-emerald-800 font-semibold">Since 1996</span>
          </div>

          <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold mb-6">
            <span className="block text-gray-900">About</span>
            <span className="block text-emerald-700">Chandra Jewellery</span>
          </h1>

          <p className="text-xl md:text-2xl text-gray-600 mb-12 max-w-3xl mx-auto">
            Crafting timeless traditions with trust, quality, and wholesale excellence since 1996
          </p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-16">
            {STATISTICS.map((stat) => (
              <div key={stat.label} className="transform hover:scale-105 transition-all duration-300">
                <div className="text-4xl md:text-5xl font-bold text-emerald-700 mb-2">{stat.value}</div>
                <div className="text-gray-600 text-sm md:text-base">{stat.label}</div>
              </div>
            ))}
          </div>

          <div className="flex justify-center gap-8 flex-wrap">
            {FLOATING_ICONS.map((icon, index) => (
              <i key={index} className={`${icon} text-4xl text-emerald-600 opacity-40`} />
            ))}
          </div>
        </div>
      </section>

      {/* Our Story */}
      <section className="py-20 px-4 bg-emerald-50">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="text-emerald-700 font-semibold text-lg">OUR STORY</div>
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900">
              A Legacy of <span className="text-emerald-700">Craftsmanship</span>
            </h2>
            <div className="space-y-6 text-gray-600 text-lg leading-relaxed">
              <p>
                In 1996, a young and passionate jewellery artisan named{' '}
                <span className="font-semibold text-emerald-700">A. Gajendiran</span> envisioned a brand that celebrates
                both heritage and innovation. What began as a wholesale business supplying exquisite ornaments to retailers
                across the country has now transformed into a mission — to bring those very same pieces directly to
                jewellery lovers everywhere.
              </p>
              <p>
                Sri Chandra Jewel crafts was built on trust, fair pricing, and the finest materials. And now, with the
                launch of our e-commerce platform, we continue that legacy by offering handcrafted gold, silver, diamond,
                and platinum jewellery at wholesale rates.
              </p>
              <p className="italic text-emerald-700 border-l-4 border-emerald-600 pl-4 py-2">
                Whether you&apos;re shopping for tradition, trend, or timelessness, we&apos;re here to craft your story
                in sparkle.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 mt-8">
              {FEATURES.map((feature) => (
                <div
                  key={feature.title}
                  className="flex items-start gap-4 p-4 bg-white rounded-lg border border-emerald-100 hover:border-emerald-300 transition-all"
                >
                  <i className={`${feature.icon} text-2xl text-emerald-700 mt-1`} />
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-1">{feature.title}</h3>
                    <p className="text-gray-600 text-sm">{feature.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative rounded-2xl overflow-hidden border-4 border-emerald-100">
            <img
              src="https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=800&auto=format&fit=crop"
              alt="Chandra Jewellery Workshop"
              className="w-full h-[600px] object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-emerald-900/30 to-transparent" />
            <div className="absolute bottom-8 left-8 right-8 text-white">
              <p className="text-xl font-semibold">
                &quot;Built on trust, fair pricing, and the finest materials since 1996&quot;
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* About Us */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              About <span className="text-emerald-700">Us</span>
            </h2>
            <p className="text-gray-600 text-lg max-w-4xl mx-auto">
              Bringing wholesale excellence directly to retail customers
            </p>
          </div>

          <div className="bg-emerald-50 p-8 md:p-12 rounded-2xl border border-emerald-100 text-gray-700">
            <p className="text-xl leading-relaxed mb-6">
              <span className="font-bold text-emerald-700">Sri Chandra Jewellery</span> was founded in 1996 by{' '}
              <span className="font-semibold">A. Gajendiran</span> and is built on the timeless traditions of
              craftsmanship and trust. For over two decades, we have served the wholesale jewellery market, offering
              exceptional quality in gold, silver, diamond, and platinum ornaments.
            </p>
            <p className="text-xl leading-relaxed mb-6">
              Today, we bring that same excellence directly to you—our retail customers—at wholesale prices. Whether
              it&apos;s antique heirlooms, custom bridal sets, or the latest trending designs, our in-house creations
              combine tradition with trend and craftsmanship with value.
            </p>
            <p className="text-xl leading-relaxed mb-6">
              Now available across India, as <span className="font-bold text-emerald-700">LOTUSJEWELS.IN</span> is
              stepping into the digital world to bring sparkle to every home, one masterpiece at a time.
            </p>

            <div className="bg-white p-6 rounded-lg border border-emerald-200 mt-8">
              <h3 className="text-2xl font-bold text-emerald-700 mb-4">Our Technology Services</h3>
              <p className="text-lg text-gray-700">
                We offer our technology sharing to all B2B partners and manufacturers via CAD CAM services, casting, and
                molding. Our CAD designs are available online to all, helping elevate the entire jewellery manufacturing
                ecosystem.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className="py-20 px-4 bg-emerald-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Our Core <span className="text-emerald-700">Values</span>
            </h2>
            <p className="text-gray-600 text-lg">The foundation of everything we do</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {VALUES.map((value, index) => (
              <div
                key={value.title}
                className="bg-white p-8 rounded-2xl border border-emerald-100 hover:border-emerald-300 transition-all group"
              >
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center group-hover:bg-emerald-200 transition-all">
                    <i className={`${value.icon} text-xl text-emerald-700`} />
                  </div>
                  <span className="text-3xl font-bold text-emerald-200 group-hover:text-emerald-300">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">{value.title}</h3>
                <p className="text-gray-600">{value.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Founder Section */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-6xl mx-auto bg-emerald-50 rounded-2xl border border-emerald-100 overflow-hidden md:flex">
          <div className="md:w-1/3 bg-emerald-100 p-8 flex flex-col justify-center text-center">
            <div className="w-40 h-40 rounded-full bg-emerald-700 flex items-center justify-center text-white text-5xl font-bold mx-auto mb-6">
              AG
            </div>
            <h3 className="text-2xl font-bold text-emerald-900 mb-2">A. Gajendiran</h3>
            <p className="text-emerald-700 font-semibold">Founder &amp; Master Artisan</p>
            <p className="text-gray-600 mt-4">Established in 1996</p>
          </div>

          <div className="md:w-2/3 p-8 md:p-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">
              From Vision to <span className="text-emerald-700">Reality</span>
            </h2>
            <div className="space-y-6 text-gray-700 text-lg">
              <p>
                &quot;What started as a small wholesale business in 1996 has grown into a brand that represents trust,
                quality, and excellence in jewellery craftsmanship. My vision was always to make fine jewellery accessible
                while maintaining the highest standards of quality.&quot;
              </p>
              <p>
                &quot;We began by supplying to retailers across India, earning their trust through consistent quality and
                fair pricing. Today, I&apos;m proud that we can offer the same wholesale excellence directly to customers
                through our retail and online platforms.&quot;
              </p>
              <p className="italic border-l-4 border-emerald-600 pl-6 py-3 bg-white/70">
                &quot;Our journey is built on a simple principle: Every piece of jewellery should tell a story and be
                crafted with the same care we would give to our own family heirlooms.&quot;
              </p>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-6">
              <div className="text-center p-4 bg-white rounded-lg border border-emerald-100">
                <div className="text-3xl font-bold text-emerald-700 mb-2">1996</div>
                <div className="text-gray-600">Founded</div>
              </div>
              <div className="text-center p-4 bg-white rounded-lg border border-emerald-100">
                <div className="text-3xl font-bold text-emerald-700 mb-2">28+</div>
                <div className="text-gray-600">Years of Excellence</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="py-20 px-4 bg-emerald-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Our <span className="text-emerald-700">Services</span>
            </h2>
            <p className="text-gray-600 text-lg">Beyond retail - Empowering the industry</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-2xl border border-emerald-100 hover:border-emerald-300 transition-all">
              <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-6">
                <i className="fas fa-gem text-2xl text-emerald-700" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Retail Excellence</h3>
              <p className="text-gray-600 mb-4">
                Handcrafted gold, silver, diamond, and platinum jewellery at wholesale prices directly to customers.
              </p>
              <ul className="space-y-2 text-emerald-700">
                <li className="flex items-center gap-2"><i className="fas fa-check-circle" /><span>Antique heirlooms</span></li>
                <li className="flex items-center gap-2"><i className="fas fa-check-circle" /><span>Custom bridal sets</span></li>
                <li className="flex items-center gap-2"><i className="fas fa-check-circle" /><span>Trending designs</span></li>
              </ul>
            </div>

            <div className="bg-white p-8 rounded-2xl border border-emerald-100 hover:border-emerald-300 transition-all">
              <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-6">
                <i className="fas fa-laptop-code text-2xl text-emerald-700" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Technology Sharing</h3>
              <p className="text-gray-600 mb-4">
                CAD CAM services, casting, and molding technology available to B2B partners and manufacturers.
              </p>
              <ul className="space-y-2 text-emerald-700">
                <li className="flex items-center gap-2"><i className="fas fa-check-circle" /><span>CAD design library</span></li>
                <li className="flex items-center gap-2"><i className="fas fa-check-circle" /><span>Casting services</span></li>
                <li className="flex items-center gap-2"><i className="fas fa-check-circle" /><span>Molding solutions</span></li>
              </ul>
            </div>

            <div className="bg-white p-8 rounded-2xl border border-emerald-100 hover:border-emerald-300 transition-all">
              <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-6">
                <i className="fas fa-store text-2xl text-emerald-700" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Digital Presence</h3>
              <p className="text-gray-600 mb-4">
                Available across India through LOTUSJEWELS.IN - Bringing sparkle to every home online.
              </p>
              <ul className="space-y-2 text-emerald-700">
                <li className="flex items-center gap-2"><i className="fas fa-check-circle" /><span>Nationwide delivery</span></li>
                <li className="flex items-center gap-2"><i className="fas fa-check-circle" /><span>Secure online shopping</span></li>
                <li className="flex items-center gap-2"><i className="fas fa-check-circle" /><span>Virtual consultations</span></li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-emerald-700 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-bold mb-6">Experience the Chandra Difference</h2>
          <p className="text-xl mb-8 opacity-95">
            Wholesale excellence at retail prices, backed by 28 years of trust
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="px-8 py-4 bg-white text-emerald-700 rounded-full font-semibold text-lg hover:bg-emerald-50 transition-all border-2 border-white"
            >
              <i className="fas fa-gem mr-2" />
              Shop Collections
            </button>
            <button
              type="button"
              onClick={() => window.open('https://chandrajewel.rxsquare.in/', '_blank')}
              className="px-8 py-4 bg-transparent border-2 border-white text-white rounded-full font-semibold text-lg hover:bg-white hover:text-emerald-700 transition-all"
            >
              <i className="fas fa-globe mr-2" />
              Visit ChandraJewel.IN
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default OurStoryPage;
