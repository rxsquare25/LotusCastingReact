import React from 'react';
import { useNavigate } from 'react-router-dom';

export type PolicyType = 'privacy' | 'return' | 'terms';

interface PolicyPageProps {
  type: PolicyType;
}

const POLICY_CONFIG = {
  privacy: {
    title: 'Privacy Policy',
    heroTitle: 'Your Privacy Matters to Us',
    heroSubtitle:
      'At SRI CHANDRA JEWEL CRAFTS (GSTIN: 33AEFPG8834D1ZR), we value your privacy. This Privacy Policy explains how we collect, use, disclose, and protect your personal information when you purchase our digital jewellery design files (STL files, CAM products) and related services.',
    sections: [
      {
        id: 'information-collected',
        title: 'Information We Collect',
        body: 'As a GST registered business (GSTIN: 33AEFPG8834D1ZR), we collect business details (company name, GSTIN, address), contact information (email, phone number, billing address), transaction history, GST invoices, and digital file download logs necessary to fulfil orders and comply with Indian tax regulations.',
      },
      {
        id: 'use-of-information',
        title: 'How We Use Your Information',
        body: 'We use collected data to process orders and deliver STL/CAM files, issue GST-compliant invoices, provide customer and technical support, improve our design library, and prevent unauthorized redistribution of digital designs.',
      },
      {
        id: 'data-sharing',
        title: 'Sharing Your Information',
        body: 'We never sell your personal information. Data is shared only with trusted payment processors (such as Razorpay), cloud storage infrastructure, and tax/regulatory authorities when required by applicable law.',
      },
      {
        id: 'data-security',
        title: 'Data Security',
        body: 'We maintain technical and organizational safeguards including encrypted API communication, authenticated access tokens, and restricted database access to protect account and transaction records.',
      },
      {
        id: 'your-rights',
        title: 'Your Rights',
        body: 'You may request access, correction, or deletion of your account information at any time by emailing cjcdiamonds@gmail.com or calling +91 98410 23858.',
      },
    ],
  },
  return: {
    title: 'Return & Refund Policy',
    heroTitle: 'Digital Product Return Policy',
    heroSubtitle:
      'At SRI CHANDRA JEWEL CRAFTS, we specialize in digital jewellery designs (STL files) and CAM products. Due to the instant-download digital nature of our products, please review our return and support terms below.',
    sections: [
      {
        id: 'stl-files',
        title: 'STL Files Policy (Digital Downloads)',
        body: 'All STL digital design file sales are final and non-refundable once the file is purchased or downloaded. If a file is corrupted or has mesh/technical errors, contact support within 48 hours for a corrected replacement file at no extra cost.',
      },
      {
        id: 'cam-molds',
        title: 'CAM Products & Rubber Molds',
        body: 'Made-to-order CAM prints, wax models, and rubber molds are customized specifically for your order and cannot be returned unless physically damaged in transit or mismatched with the approved design.',
      },
      {
        id: 'cancellation',
        title: 'Order Cancellation',
        body: 'CAM and rubber mold orders can be cancelled only while their status remains Pending, prior to production start. Completed digital STL purchases cannot be cancelled.',
      },
      {
        id: 'gst-documentation',
        title: 'GST Invoicing & Refunds',
        body: 'Any approved refund for eligible damaged physical CAM orders will be processed back to the original Razorpay payment method within 5-7 business days, accompanied by an adjusted credit note against your GST invoice.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    heroTitle: 'Digital Product Terms',
    heroSubtitle:
      'These Terms & Conditions govern your use of SRI CHANDRA JEWEL CRAFTS (GSTIN: 33AEFPG8834D1ZR) for purchasing digital jewellery designs (STL files), CAM products, and custom ornaments.',
    sections: [
      {
        id: 'digital-products',
        title: 'Digital Product Terms',
        body: 'All digital STL design sales are final. Purchases grant a single-business commercial manufacturing licence to cast and produce jewellery pieces, not to resell or redistribute the digital CAD/STL source file itself.',
      },
      {
        id: 'license-usage',
        title: 'License and Usage',
        body: 'Designs purchased on our platform may not be shared, sub-licensed, uploaded to public marketplaces, or distributed to third parties in digital format.',
      },
      {
        id: 'gst-payment',
        title: 'GST and Payment',
        body: 'All prices are transparently itemized with applicable Indian GST during checkout. Payments are processed securely via Razorpay. Registered GST businesses can enter their GSTIN in their vendor profile for B2B tax invoices.',
      },
      {
        id: 'technical-requirements',
        title: 'Technical Requirements',
        body: 'Customers are responsible for maintaining compatible CAD/CAM software and 3D printing/milling hardware suitable for standard STL/3DM mesh files.',
      },
      {
        id: 'governing-law',
        title: 'Governing Law',
        body: 'These terms are governed by the laws of India, with exclusive jurisdiction in the courts of Chennai, Tamil Nadu.',
      },
    ],
  },
};

const PolicyPage: React.FC<PolicyPageProps> = ({ type }) => {
  const navigate = useNavigate();
  const cfg = POLICY_CONFIG[type];

  return (
    <div className="min-h-screen bg-emerald-50">
      <header className="bg-emerald-800 shadow-lg">
        <div className="container mx-auto px-4 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="p-2.5 bg-emerald-700 hover:bg-emerald-600 rounded-xl transition"
              aria-label="Go back"
            >
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div>
              <h1 className="text-xl md:text-2xl font-bold text-white">{cfg.title}</h1>
              <p className="text-white/90 text-xs sm:text-sm">SRI CHANDRA JEWEL CRAFTS</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs sm:text-sm text-white/90 bg-emerald-700 px-3 py-1.5 rounded-full border border-emerald-600">
              GSTIN: 33AEFPG8834D1ZR
            </span>
            <button
              type="button"
              onClick={() => window.print()}
              className="text-xs sm:text-sm bg-white text-emerald-800 font-semibold px-3 py-1.5 rounded-full hover:bg-emerald-50"
            >
              Print
            </button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-5xl mx-auto bg-white rounded-2xl shadow-sm overflow-hidden border border-emerald-100">
          <div className="bg-emerald-700 text-white p-6 md:p-10 text-center">
            <h2 className="text-2xl md:text-3xl font-bold mb-4">{cfg.heroTitle}</h2>
            <p className="text-emerald-100 max-w-3xl mx-auto leading-relaxed">{cfg.heroSubtitle}</p>
          </div>

          <div className="p-6 md:p-8 space-y-6">
            {/* Table of Contents */}
            <div className="bg-emerald-50 border border-emerald-200 p-5 rounded-xl">
              <h3 className="font-bold text-emerald-800 mb-3 text-lg">Contents</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {cfg.sections.map((section, idx) => (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    className="flex items-center p-3 bg-white hover:bg-emerald-50 rounded-lg border border-emerald-100 transition"
                  >
                    <span className="text-emerald-700 font-bold bg-emerald-100 w-7 h-7 flex items-center justify-center rounded-md mr-3 text-sm">
                      {idx + 1}
                    </span>
                    <span className="text-gray-700 text-sm font-medium">{section.title}</span>
                  </a>
                ))}
              </div>
            </div>

            {/* Sections */}
            {cfg.sections.map((section, idx) => (
              <section
                key={section.id}
                id={section.id}
                className="scroll-mt-24 bg-white p-6 rounded-xl border border-emerald-200"
              >
                <h3 className="text-xl font-bold text-gray-900 mb-3 pb-2 border-b border-emerald-100 flex items-center">
                  <span className="bg-emerald-700 text-white rounded-lg w-8 h-8 flex items-center justify-center mr-3 text-sm">
                    {idx + 1}
                  </span>
                  {section.title}
                </h3>
                <p className="text-gray-700 leading-relaxed">{section.body}</p>
              </section>
            ))}

            {/* Legal Contact */}
            <div className="bg-emerald-50 border border-emerald-200 p-5 rounded-xl text-sm text-gray-700">
              <p className="font-bold text-emerald-900 mb-1">Registered Business Contact</p>
              <p>SRI CHANDRA JEWEL CRAFTS (Proprietor: GAJENDIRAN)</p>
              <p>No. 3, Badrivecraswamy St, Park Town, Chennai - 600 003 | GSTIN: 33AEFPG8834D1ZR</p>
              <p>Email: cjcdiamonds@gmail.com | Phone: +91 98410 23858</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default PolicyPage;
