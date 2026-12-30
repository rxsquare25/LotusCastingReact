import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import html2pdf from 'html2pdf.js';
import { runtimeConfig } from '../config/runtime';
import { useToast } from '../context/ToastContext';
import { invoiceAPI } from '../services/api';
import { fetchGstSettings } from '../utils/gst';

const OrdersPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const IMG_URL = runtimeConfig.imgURL.replace(/\/$/, '');
  const backendBase = runtimeConfig.backendBase.endsWith('/')
    ? runtimeConfig.backendBase
    : `${runtimeConfig.backendBase}/`;
  const website = runtimeConfig.website.toLowerCase();

  const initialTab = (searchParams.get('tab') as any) || 'enquiries';
  const [activeTab, setActiveTab] = useState<'enquiries' | 'purchases' | 'orders' | 'basic_purchases'>(initialTab);
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [basicPurchases, setBasicPurchases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [generatingPdfId, setGeneratingPdfId] = useState<string | null>(null);

  const getToken = () => localStorage.getItem('authToken') || localStorage.getItem('token');

  const fetchAllOrders = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const headers = { Authorization: `Bearer ${token}` };

    try {
      const [enqRes, ordRes, basicRes, camRes] = await Promise.all([
        fetch(`${backendBase}enquiries/my-enquiries`, { headers }).then((r) => r.json()).catch(() => null),
        fetch(`${backendBase}orders/my-orders`, { headers }).then((r) => r.json()).catch(() => null),
        fetch(`${backendBase}products/direct/orders`, { headers }).then((r) => r.json()).catch(() => null),
        fetch(`${backendBase}cam-orders/my-orders`, { headers }).then((r) => r.json()).catch(() => null),
      ]);

      let combinedEnquiries = enqRes?.success && Array.isArray(enqRes.data) ? enqRes.data : [];

      if (ordRes?.success && Array.isArray(ordRes.data)) {
        setPurchases(
          ordRes.data
            .filter((p: any) => !p.is_direct_product)
            .sort((a: any, b: any) => b.id - a.id)
        );
      }

      if (basicRes?.success && Array.isArray(basicRes.data)) {
        const mapped = basicRes.data.map((p: any) => ({
          ...p,
          order: p.order ? Number(p.order) : p.enquiry ? 0 : 1,
          enquiry: p.enquiry ? Number(p.enquiry) : 0,
        }));
        setBasicPurchases(mapped.sort((a: any, b: any) => b.id - a.id));

        const directEnq = mapped
          .filter((p: any) => Number(p.enquiry) === 1)
          .map((p: any) => {
            let det = p.purchased_product_details;
            if (typeof det === 'string') {
              try { det = JSON.parse(det); } catch { det = {}; }
            }
            return {
              id: p.id,
              status: p.status || 'submitted',
              created_at: p.created_at,
              _is_direct_enquiry: true,
              enquiry_product_details: {
                product_name: det?.name || det?.product_name || 'Direct Product',
                images: det?.images || [],
                price: det?.lotusjewel_direct_price || det?.price || 0,
              },
            };
          });
        combinedEnquiries = [...combinedEnquiries, ...directEnq];
      }

      combinedEnquiries.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      setEnquiries(combinedEnquiries);

      if (camRes?.success && Array.isArray(camRes.data)) {
        setOrders(camRes.data);
      }
    } finally {
      setLoading(false);
    }
  }, [backendBase]);

  useEffect(() => {
    fetchAllOrders();
  }, [fetchAllOrders]);

  const parseJson = (val: any) => {
    if (!val) return null;
    if (typeof val === 'string') {
      try { return JSON.parse(val); } catch { return null; }
    }
    return val;
  };

  const resolveImg = (path?: string) => {
    if (!path) return '/fallback/no_img2.png';
    if (path.startsWith('http')) return path;
    return `${IMG_URL}${path.startsWith('/') ? '' : '/'}${path}`;
  };

  const downloadStlFile = async (filePricingId: any, fallbackName: string) => {
    const token = getToken();
    try {
      const res = await fetch(`${backendBase}orders/download/${filePricingId}`, {
        headers: { Authorization: `Bearer ${token}` },
      }).then((r) => r.json());
      if (res.success && res.downloadUrl) {
        const a = document.createElement('a');
        a.href = res.downloadUrl;
        a.download = res.fileName || fallbackName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        showToast('Downloading', res.fileName || fallbackName, 'success');
      } else {
        showToast('Unavailable', res.message || 'File not available for download', 'warning');
      }
    } catch {
      showToast('Error', 'Download failed', 'error');
    }
  };

  const cancelCamOrder = async (orderId: number) => {
    if (!confirm('Are you sure you want to cancel this order?')) return;
    const token = getToken();
    const res = await fetch(`${backendBase}cam-orders/update-status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ order_id: orderId, order_status: 'cancelled' }),
    }).then((r) => r.json());
    if (res.success) {
      showToast('Cancelled', 'Order cancelled successfully', 'info');
      fetchAllOrders();
    }
  };

  const generateInvoicePDF = async (item: any, kind: 'purchase' | 'cam' | 'basic') => {
    const key = `${kind}-${item.id}`;
    setGeneratingPdfId(key);
    try {
      const [invRes, gstSettings] = await Promise.all([
        invoiceAPI.getInvoices().catch(() => null),
        fetchGstSettings().catch(() => null),
      ]);
      const company = invRes?.data?.[0] || {};
      const userData = (() => {
        try {
          return JSON.parse(localStorage.getItem('user') || '{}');
        } catch {
          return {};
        }
      })();
      const det = parseJson(item.purchased_product_details) || {};
      const prefix = company.invoice_prefix || 'INV';
      const invNumber =
        kind === 'purchase'
          ? `${prefix}-${item.id}`
          : `${prefix}-${item.order_number || item.id}`;
      const productName = det.product_name || det.name || 'Jewellery Product';
      const totalAmt = Number(item.amount || 0);
      const gstPercent = Number(gstSettings?.gst_percentage || 0);
      const hasGst = Boolean(gstSettings?.enabled && gstPercent > 0);
      const baseAmt = hasGst ? totalAmt / (1 + gstPercent / 100) : totalAmt;
      const gstAmt = hasGst ? totalAmt - baseAmt : 0;

      const wrapper = document.createElement('div');
      wrapper.style.width = '780px';
      wrapper.style.padding = '32px';
      wrapper.style.backgroundColor = '#ffffff';
      wrapper.style.fontFamily = 'Arial, sans-serif';
      wrapper.style.color = '#1f2937';
      wrapper.innerHTML = `
        <div style="background:linear-gradient(135deg,#1a237e,#283593);color:#fff;padding:24px;border-bottom:4px solid #ffd700;display:flex;justify-content:space-between;align-items:flex-start;">
          <div>
            <h1 style="margin:0 0 8px 0;font-size:20px;font-weight:800;">SRI CHANDRA JEWEL CRAFTS</h1>
            <div style="font-size:12px;line-height:1.5;">
              <div>No:3, Badriveeraswamy Street, Park Town, Chennai, TN 600003</div>
              <div>Phone: 94458 44624 ${company.email ? `| ${company.email}` : ''}</div>
              <div style="font-weight:700;margin-top:4px;">GSTIN: ${gstSettings?.gst_number || company.gst_number || '33AEFPG8834D1ZR'}</div>
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:26px;font-weight:900;letter-spacing:1px;">TAX INVOICE</div>
            <div style="font-size:12px;margin-top:6px;">
              <div><strong>Invoice No:</strong> ${invNumber}</div>
              <div><strong>Date:</strong> ${new Date(item.created_at || Date.now()).toLocaleDateString('en-IN')}</div>
            </div>
          </div>
        </div>
        <div style="padding:20px;background:#f8f9fa;border-bottom:1px solid #e5e7eb;display:flex;justify-content:space-between;font-size:13px;">
          <div>
            <div style="font-weight:700;color:#111827;margin-bottom:4px;">Bill To</div>
            <div>${userData.name || 'Customer'}</div>
            ${userData.company ? `<div>${userData.company}</div>` : ''}
            ${userData.email ? `<div>${userData.email}</div>` : ''}
            ${userData.phone ? `<div>${userData.phone}</div>` : ''}
          </div>
          <div style="text-align:right;">
            <div style="font-weight:700;color:#111827;margin-bottom:4px;">Order Info</div>
            <div>Payment ID: ${item.razorpay_payment_id || 'N/A'}</div>
            <div>Type: ${kind === 'cam' ? item.selected_file_type || 'CAM' : kind.toUpperCase()}</div>
          </div>
        </div>
        <table style="width:100%;border-collapse:collapse;margin-top:16px;font-size:13px;">
          <thead>
            <tr style="background:#f3f4f6;text-align:left;">
              <th style="padding:10px;border:1px solid #e5e7eb;">Item Description</th>
              <th style="padding:10px;border:1px solid #e5e7eb;text-align:right;">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding:12px;border:1px solid #e5e7eb;">${productName}</td>
              <td style="padding:12px;border:1px solid #e5e7eb;text-align:right;">₹${baseAmt.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</td>
            </tr>
            ${
              hasGst
                ? `<tr><td style="padding:10px;border:1px solid #e5e7eb;text-align:right;">GST (${gstPercent}%)</td><td style="padding:10px;border:1px solid #e5e7eb;text-align:right;">₹${gstAmt.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</td></tr>`
                : ''
            }
            <tr style="background:#ecfdf5;font-weight:700;">
              <td style="padding:12px;border:1px solid #e5e7eb;text-align:right;">Grand Total</td>
              <td style="padding:12px;border:1px solid #e5e7eb;text-align:right;color:#065f46;">₹${totalAmt.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</td>
            </tr>
          </tbody>
        </table>
      `;
      document.body.appendChild(wrapper);
      await html2pdf()
        .set({
          margin: [10, 10, 10, 10],
          filename: `invoice_${invNumber}.pdf`,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        })
        .from(wrapper)
        .save();
      document.body.removeChild(wrapper);
      showToast('Downloaded', `Invoice ${invNumber} generated`, 'success');
    } catch (err: any) {
      showToast('Invoice Error', err?.message || 'Unable to generate PDF invoice', 'error');
    } finally {
      setGeneratingPdfId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Order Management</h1>
          <p className="text-gray-600 text-sm">Track your jewellery enquiries and purchases in one place</p>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-gray-200 mb-6 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('enquiries')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 ${
              activeTab === 'enquiries' ? 'bg-green-600 text-white' : 'bg-white text-gray-700 border'
            }`}
          >
            <span>Enquiries</span>
            <span className="px-2 py-0.5 rounded-full text-xs bg-green-100 text-green-800">{enquiries.length}</span>
          </button>

          {website !== 'lotusjewel' && (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('purchases')}
                className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 ${
                  activeTab === 'purchases' ? 'bg-green-600 text-white' : 'bg-white text-gray-700 border'
                }`}
              >
                <span>Purchases</span>
                <span className="px-2 py-0.5 rounded-full text-xs bg-blue-100 text-blue-800">{purchases.length}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 ${
                  activeTab === 'orders' ? 'bg-green-600 text-white' : 'bg-white text-gray-700 border'
                }`}
              >
                <span>CAM &amp; RUBBER MOULD Orders</span>
                <span className="px-2 py-0.5 rounded-full text-xs bg-purple-100 text-purple-800">{orders.length}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('basic_purchases')}
                className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 ${
                  activeTab === 'basic_purchases' ? 'bg-green-600 text-white' : 'bg-white text-gray-700 border'
                }`}
              >
                <span>Basic Purchases</span>
                <span className="px-2 py-0.5 rounded-full text-xs bg-indigo-100 text-indigo-800">{basicPurchases.length}</span>
              </button>
            </>
          )}
        </div>

        {loading ? (
          <div className="py-16 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto" />
          </div>
        ) : activeTab === 'enquiries' ? (
          <div className="space-y-4">
            {enquiries.length === 0 ? (
              <div className="bg-white rounded-xl p-10 text-center text-gray-500">No enquiries found.</div>
            ) : (
              enquiries.map((enq) => {
                const det = parseJson(enq.enquiry_product_details) || {};
                const img = det.images?.[0] || det.product_images?.[0];
                return (
                  <div key={`${enq._is_direct_enquiry ? 'd' : 'e'}-${enq.id}`} className="bg-white rounded-xl p-4 border shadow-sm flex flex-col sm:flex-row justify-between gap-4">
                    <div className="flex gap-4">
                      <img src={resolveImg(img)} alt={det.product_name || 'Product'} className="w-20 h-20 object-cover rounded-lg" />
                      <div>
                        <p className="text-xs text-gray-500 font-semibold">#ENQ{String(enq.id).padStart(5, '0')}</p>
                        <h3 className="font-bold text-gray-900">{det.product_name || enq.product_name || 'Jewellery Product'}</h3>
                        <p className="text-xs text-gray-500 mt-1">
                          {enq.created_at ? new Date(enq.created_at).toLocaleDateString() : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center">
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800 capitalize">
                        {enq.status || 'submitted'}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : activeTab === 'purchases' ? (
          <div className="space-y-4">
            {purchases.length === 0 ? (
              <div className="bg-white rounded-xl p-10 text-center text-gray-500">No purchases found.</div>
            ) : (
              purchases.map((pur) => {
                const det = parseJson(pur.purchased_product_details) || {};
                const files = parseJson(pur.purchased_files) || [];
                return (
                  <div key={pur.id} className="bg-white rounded-xl p-4 border shadow-sm flex flex-col sm:flex-row justify-between gap-4">
                    <div className="flex gap-4">
                      <img src={resolveImg(det.product_images?.[0] || det.images?.[0])} alt={det.product_name} className="w-20 h-20 object-cover rounded-lg" />
                      <div>
                        <p className="text-xs text-gray-500 font-semibold">#PUR{String(pur.id).padStart(5, '0')}</p>
                        <h3 className="font-bold text-gray-900">{det.product_name || 'Purchased Design'}</h3>
                        <p className="text-sm font-bold text-green-600">₹{Number(pur.amount || 0).toLocaleString('en-IN')}</p>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {Array.isArray(files) &&
                            files.map((f: any, idx: number) =>
                              f.stl_file_link ? (
                                <a
                                  key={idx}
                                  href={f.stl_file_link}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="px-3 py-1 bg-blue-600 text-white text-xs rounded-lg"
                                >
                                  Open Link
                                </a>
                              ) : (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => downloadStlFile(f.file_pricing_id, f.file_name || 'design.stl')}
                                  className="px-3 py-1 bg-green-600 text-white text-xs rounded-lg"
                                >
                                  Download {f.file_type || 'File'}
                                </button>
                              )
                            )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {pur.payment_status === 'completed' && (
                        <button
                          type="button"
                          disabled={generatingPdfId === `purchase-${pur.id}`}
                          onClick={() => generateInvoicePDF(pur, 'purchase')}
                          className="px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold rounded-lg disabled:opacity-50"
                        >
                          {generatingPdfId === `purchase-${pur.id}` ? 'Generating...' : 'Download Invoice'}
                        </button>
                      )}
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 capitalize">
                        {pur.payment_status || 'completed'}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : activeTab === 'orders' ? (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="bg-white rounded-xl p-10 text-center text-gray-500">No CAM / Rubber Mould orders found.</div>
            ) : (
              orders.map((ord) => {
                const det = parseJson(ord.purchased_product_details) || {};
                return (
                  <div key={ord.id} className="bg-white rounded-xl p-4 border shadow-sm flex flex-col sm:flex-row justify-between gap-4">
                    <div className="flex gap-4">
                      <img src={resolveImg(det.product_images?.[0] || det.images?.[0])} alt={det.product_name} className="w-20 h-20 object-cover rounded-lg" />
                      <div>
                        <p className="text-xs text-gray-500 font-semibold">#{ord.order_number || ord.id}</p>
                        <h3 className="font-bold text-gray-900">{det.product_name || 'CAM Order'}</h3>
                        <p className="text-xs text-gray-600">Type: {ord.selected_file_type}</p>
                        <p className="text-sm font-bold text-green-600">₹{Number(ord.amount || 0).toLocaleString('en-IN')}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        disabled={generatingPdfId === `cam-${ord.id}`}
                        onClick={() => generateInvoicePDF(ord, 'cam')}
                        className="px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold rounded-lg disabled:opacity-50"
                      >
                        {generatingPdfId === `cam-${ord.id}` ? 'Generating...' : 'Invoice'}
                      </button>
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 capitalize">
                        {ord.order_status || 'pending'}
                      </span>
                      {ord.order_status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => cancelCamOrder(ord.id)}
                          className="text-xs text-red-600 hover:underline font-semibold"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {basicPurchases.length === 0 ? (
              <div className="bg-white rounded-xl p-10 text-center text-gray-500">No basic purchases found.</div>
            ) : (
              basicPurchases.map((bp) => {
                const det = parseJson(bp.purchased_product_details) || {};
                return (
                  <div key={bp.id} className="bg-white rounded-xl p-4 border shadow-sm flex flex-col sm:flex-row justify-between gap-4">
                    <div className="flex gap-4">
                      <img src={resolveImg(det.images?.[0])} alt={det.name} className="w-20 h-20 object-cover rounded-lg" />
                      <div>
                        <p className="text-xs text-gray-500 font-semibold">#ORD{String(bp.id).padStart(5, '0')}</p>
                        <h3 className="font-bold text-gray-900">{det.name || det.product_name || 'Product'}</h3>
                        <p className="text-sm font-bold text-green-600">₹{Number(bp.amount || 0).toLocaleString('en-IN')}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        disabled={generatingPdfId === `basic-${bp.id}`}
                        onClick={() => generateInvoicePDF(bp, 'basic')}
                        className="px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold rounded-lg disabled:opacity-50"
                      >
                        {generatingPdfId === `basic-${bp.id}` ? 'Generating...' : 'Invoice'}
                      </button>
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800 capitalize">
                        {bp.status || 'completed'}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default OrdersPage;
