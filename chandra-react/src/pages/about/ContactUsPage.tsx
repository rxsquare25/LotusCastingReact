import React, { useState } from 'react';

const ContactUsPage: React.FC = () => {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    service: '',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) {
      setSubmitMessage('Please fill in all required fields.');
      setSubmitSuccess(false);
      return;
    }

    setIsSubmitting(true);
    setSubmitMessage('');

    setTimeout(() => {
      setIsSubmitting(false);
      setSubmitSuccess(true);
      setSubmitMessage('Thank you for your message! We will get back to you soon.');
      setForm({ name: '', email: '', phone: '', service: '', message: '' });

      setTimeout(() => {
        setSubmitMessage('');
      }, 5000);
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white">
      {/* Hero */}
      <section className="py-12 bg-gradient-to-r from-green-50 via-white to-green-50">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center mb-10">
            <h2 className="font-serif text-4xl md:text-5xl font-bold text-gray-800 mb-4">
              Sri Chandra{' '}
              <span className="bg-gradient-to-r from-emerald-500 to-emerald-700 bg-clip-text text-transparent">
                Jewel
              </span>{' '}
              Crafts
            </h2>
            <p className="text-gray-600 text-lg max-w-2xl mx-auto">
              Specializing in computerized X-Ray testing, CAD/CAM casting, and exquisite gold &amp; diamond ornament
              manufacturing.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            <div className="bg-gradient-to-b from-white to-green-50 p-6 rounded-lg shadow-lg text-center border border-green-100 hover:border-green-300 transition-all duration-300">
              <div className="bg-gradient-to-br from-green-500 to-emerald-600 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 shadow-md">
                <i className="fas fa-gem text-white text-2xl" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Testing Services</h3>
              <p className="text-gray-600">
                Computerized X-Ray Gold, Silver &amp; Platinum Testing with precision accuracy.
              </p>
            </div>

            <div className="bg-gradient-to-b from-white to-green-50 p-6 rounded-lg shadow-lg text-center border border-green-100 hover:border-green-300 transition-all duration-300">
              <div className="bg-gradient-to-br from-green-500 to-emerald-600 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 shadow-md">
                <i className="fas fa-industry text-white text-2xl" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Casting Services</h3>
              <p className="text-gray-600">CAD, CAM, Casting for Gold and Silver with modern technology.</p>
            </div>

            <div className="bg-gradient-to-b from-white to-green-50 p-6 rounded-lg shadow-lg text-center border border-green-100 hover:border-green-300 transition-all duration-300">
              <div className="bg-gradient-to-br from-green-500 to-emerald-600 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 shadow-md">
                <i className="fas fa-ring text-white text-2xl" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Jewelry Manufacturing</h3>
              <p className="text-gray-600">Gold &amp; Diamond ornaments with close and open setting expertise.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-16 bg-white">
        <div className="container mx-auto px-4 max-w-6xl">
          <h2 className="text-3xl md:text-4xl font-bold text-center text-gray-800 mb-12 font-serif">
            <span className="bg-gradient-to-r from-emerald-500 to-emerald-700 bg-clip-text text-transparent">
              Contact
            </span>{' '}
            Us
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Sri Chandra Jewel Crafts */}
            <div className="bg-gradient-to-br from-gray-50 to-white p-8 rounded-xl border-2 border-green-100 hover:border-green-300 transition-all duration-300 shadow-sm">
              <div className="flex items-center mb-6">
                <div className="bg-gradient-to-br from-gray-800 to-black text-white p-3 rounded-lg mr-4 shadow-md">
                  <i className="fas fa-gem text-2xl" />
                </div>
                <h3 className="text-2xl font-bold text-gray-800">Sri Chandra Jewel Crafts</h3>
              </div>

              <div className="space-y-5">
                <div className="flex items-start">
                  <div className="bg-green-100 p-2 rounded-lg mr-3">
                    <i className="fas fa-map-marker-alt text-green-700" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-800 mb-1">Address</h4>
                    <p className="text-gray-600">
                      No. 3, Badrivecraswamy St, Park Town,
                      <br />
                      Chennai - 600 003
                    </p>
                  </div>
                </div>

                <div className="flex items-start">
                  <div className="bg-green-100 p-2 rounded-lg mr-3">
                    <i className="fas fa-phone text-green-700" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-800 mb-1">Phone</h4>
                    <p className="text-gray-600">98410 23858</p>
                  </div>
                </div>

                <div className="flex items-start">
                  <div className="bg-green-100 p-2 rounded-lg mr-3">
                    <i className="fas fa-envelope text-green-700" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-800 mb-1">Email</h4>
                    <p className="text-gray-600">cjcdiamonds@gmail.com</p>
                  </div>
                </div>

                <div className="flex items-start">
                  <div className="bg-green-100 p-2 rounded-lg mr-3">
                    <i className="fas fa-file-invoice text-green-700" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-800 mb-1">GST Number</h4>
                    <p className="text-gray-600 font-mono">33AEFPG8834D1ZR</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-gray-200">
                <p className="text-gray-600">
                  <span className="font-bold text-green-700 flex items-center">
                    <i className="fas fa-star mr-2 text-yellow-500" />
                    Specialization:
                  </span>
                  Gold &amp; Diamonds ornaments manufacturing (Close Setting and Open Setting)
                </p>
              </div>
            </div>

            {/* Contact Form */}
            <div className="bg-gradient-to-b from-white to-green-50 p-8 rounded-xl shadow-lg border-2 border-green-100">
              <h3 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
                <i className="fas fa-paper-plane text-green-600 mr-3" />
                Send Us a Message
              </h3>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-gray-700 mb-2 font-medium" htmlFor="name">
                    Full Name
                  </label>
                  <input
                    type="text"
                    id="name"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-4 py-3 border border-green-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
                    placeholder="Your Name"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 mb-2 font-medium" htmlFor="email">
                    Email Address
                  </label>
                  <input
                    type="email"
                    id="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-4 py-3 border border-green-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
                    placeholder="your.email@example.com"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 mb-2 font-medium" htmlFor="phone">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    id="phone"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-4 py-3 border border-green-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
                    placeholder="Your Phone Number"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 mb-2 font-medium" htmlFor="service">
                    Service Interested In
                  </label>
                  <select
                    id="service"
                    value={form.service}
                    onChange={(e) => setForm({ ...form, service: e.target.value })}
                    className="w-full px-4 py-3 border border-green-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
                  >
                    <option value="">Select a service</option>
                    <option value="testing">Gold/Silver/Platinum Testing</option>
                    <option value="casting">Casting Services</option>
                    <option value="manufacturing">Jewelry Manufacturing</option>
                    <option value="laser">Laser Services</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-gray-700 mb-2 font-medium" htmlFor="message">
                    Message
                  </label>
                  <textarea
                    id="message"
                    rows={4}
                    required
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="w-full px-4 py-3 border border-green-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
                    placeholder="Your message..."
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-gradient-to-r from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 text-white font-bold py-3 px-4 rounded-lg transition-all duration-300 disabled:opacity-50 shadow-md"
                >
                  <i className="fas fa-paper-plane mr-2" />
                  {isSubmitting ? 'Sending...' : 'Send Message'}
                </button>

                {submitMessage && (
                  <div
                    className={`p-3 rounded-lg border-2 ${
                      submitSuccess
                        ? 'bg-green-50 text-green-800 border-green-200'
                        : 'bg-red-50 text-red-800 border-red-200'
                    }`}
                  >
                    <i
                      className={`mr-2 ${
                        submitSuccess
                          ? 'fas fa-check-circle text-green-600'
                          : 'fas fa-exclamation-circle text-red-600'
                      }`}
                    />
                    {submitMessage}
                  </div>
                )}
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Map */}
      <section className="py-12 bg-gradient-to-b from-green-50 to-white">
        <div className="container mx-auto px-4 max-w-6xl">
          <h2 className="text-3xl font-bold text-center text-gray-800 mb-8 font-serif">
            <span className="bg-gradient-to-r from-emerald-500 to-emerald-700 bg-clip-text text-transparent">Our</span>{' '}
            Locations
          </h2>
          <div className="bg-gradient-to-b from-white to-green-50 p-6 rounded-xl shadow-lg border-2 border-green-100">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
              <i className="fas fa-gem text-green-600 mr-2" />
              Sri Chandra Jewel Crafts
            </h3>
            <div className="h-64 rounded-lg overflow-hidden border border-green-200">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m17!1m12!1m3!1d3886.14769319333!2d80.2747993750785!3d13.089824687236526!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m2!1m1!2zMTPCsDA1JzIzLjQiTiA4MMKwMTYnMzguNiJF!5e0!3m2!1sen!2sin!4v1766503635772!5m2!1sen!2sin"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Sri Chandra Jewel Crafts Location"
              />
            </div>
            <div className="mt-4 text-gray-600 flex items-start">
              <i className="fas fa-map-marker-alt text-green-600 mt-1 mr-2" />
              <span>No. 3, Badrivecraswamy St, Park Town, Chennai - 600 003</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default ContactUsPage;
