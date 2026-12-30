import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI, authUtils } from '../../services/authApi';
import { crudAPI } from '../../services/api';
import { runtimeConfig } from '../../config/runtime';
import { useToast } from '../../context/ToastContext';

const VendorProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [userData, setUserData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [editSection, setEditSection] = useState<'business' | 'documents' | 'bank' | null>(null);
  const [updating, setUpdating] = useState(false);
  const [editForm, setEditForm] = useState<any>({});

  useEffect(() => {
    const load = async () => {
      if (!authUtils.isAuthenticated()) {
        setIsLoading(false);
        return;
      }
      const cached = authUtils.getCurrentUser();
      if (cached) {
        setUserData(cached);
        setEditForm({ ...cached });
      }
      try {
        const res = await crudAPI.getRecords('users', { id: cached.id, is_deleted: 0 });
        if (res?.success && res.data?.[0]) {
          const fresh = res.data[0];
          setUserData(fresh);
          setEditForm({ ...fresh });
          authUtils.storeAuthData({ user: fresh });
        }
      } catch {}
      setIsLoading(false);
    };
    load();
  }, []);

  const openDashboard = () => {
    if (!userData) return;
    const params = new URLSearchParams({
      vendor_id: String(userData.id || ''),
      user_name: String(userData.full_name || ''),
    }).toString();
    window.open(`${runtimeConfig.dashboardLoginUrl}?${params}`, '_blank', 'noopener,noreferrer');
  };

  const handleSave = async (fields: string[]) => {
    setUpdating(true);
    try {
      const payload: Record<string, any> = {};
      fields.forEach((f) => {
        payload[f] = editForm[f] || '';
      });
      const res = await crudAPI.updateRecord('users', payload, { id: userData.id });
      if (res.success) {
        const updated = { ...userData, ...payload };
        setUserData(updated);
        authUtils.storeAuthData({ user: updated });
        setEditSection(null);
        showToast('Success', 'Vendor details updated!', 'success');
      }
    } catch (err: any) {
      showToast('Error', err.message || 'Failed to update', 'error');
    } finally {
      setUpdating(false);
    }
  };

  const maskAccountNumber = (num?: string) => {
    if (!num || num.length <= 4) return num || 'Not provided';
    return '*'.repeat(num.length - 4) + num.slice(-4);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-emerald-50">
        <div className="animate-spin rounded-full h-14 w-14 border-4 border-emerald-500 border-t-transparent" />
      </div>
    );
  }

  if (!authUtils.isAuthenticated() || !userData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-emerald-50 p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 text-center max-w-md w-full">
          <h2 className="text-2xl font-bold text-gray-900 mb-3">Access Required</h2>
          <p className="text-gray-600 mb-6">Please log in to view your vendor profile</p>
          <button
            type="button"
            onClick={() => navigate('/Login/login')}
            className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white py-3 rounded-xl font-semibold"
          >
            Sign In to Continue
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 py-6">
      <div className="container mx-auto px-3 sm:px-4 max-w-7xl">
        <div className="bg-gradient-to-r from-green-600 to-emerald-600 rounded-2xl shadow-xl p-6 md:p-8 mb-8 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">{userData.full_name || 'Vendor'}</h1>
            <p className="text-emerald-100">{userData.company_name || 'Your Business'}</p>
          </div>
          <div className="bg-white/20 rounded-xl px-5 py-3 border border-white/30">
            <p className="text-emerald-100 text-xs">Account Type</p>
            <span className="font-semibold capitalize">{userData.user_type || 'vendor'}</span>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          <div className="lg:w-1/4">
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-4 space-y-2">
              <button
                type="button"
                className="w-full text-left px-4 py-3 rounded-xl border bg-emerald-50 text-emerald-700 border-emerald-200 font-medium"
              >
                PROFILE
              </button>
              <button
                type="button"
                onClick={openDashboard}
                className="w-full text-left px-4 py-3 rounded-xl border text-gray-700 hover:bg-gray-50 flex justify-between"
              >
                <span>DASHBOARD</span>
                <span>↗</span>
              </button>
              <div className="pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={async () => {
                    await authAPI.logout();
                    navigate('/Login/login');
                  }}
                  className="w-full py-3 bg-red-50 text-red-700 rounded-xl hover:bg-red-100 font-semibold"
                >
                  Logout
                </button>
              </div>
            </div>
          </div>

          <div className="lg:w-3/4 space-y-6">
            {/* Business Info */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
              <div className="bg-emerald-50 px-6 py-4 border-b flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800">Business Information</h2>
                <button
                  type="button"
                  onClick={() => setEditSection(editSection === 'business' ? null : 'business')}
                  className="px-4 py-1.5 bg-white text-emerald-600 rounded-lg border border-emerald-200 text-sm font-medium"
                >
                  {editSection === 'business' ? 'Cancel' : 'Edit'}
                </button>
              </div>
              <div className="p-6">
                {editSection !== 'business' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div><p className="text-xs text-gray-500">Full Name</p><p className="font-semibold">{userData.full_name || 'N/A'}</p></div>
                    <div><p className="text-xs text-gray-500">Company Name</p><p className="font-semibold">{userData.company_name || 'N/A'}</p></div>
                    <div><p className="text-xs text-gray-500">Contact Number</p><p className="font-semibold">{userData.contact_number || 'N/A'}</p></div>
                    <div><p className="text-xs text-gray-500">Website</p><p className="font-semibold">{userData.website || 'N/A'}</p></div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <input type="text" value={editForm.full_name || ''} onChange={(e) => setEditForm((p: any) => ({ ...p, full_name: e.target.value }))} placeholder="Full Name" className="px-3 py-2 border rounded-lg" />
                      <input type="text" value={editForm.company_name || ''} onChange={(e) => setEditForm((p: any) => ({ ...p, company_name: e.target.value }))} placeholder="Company Name" className="px-3 py-2 border rounded-lg" />
                      <input type="text" value={editForm.contact_number || ''} onChange={(e) => setEditForm((p: any) => ({ ...p, contact_number: e.target.value }))} placeholder="Contact Number" className="px-3 py-2 border rounded-lg" />
                      <input type="text" value={editForm.website || ''} onChange={(e) => setEditForm((p: any) => ({ ...p, website: e.target.value }))} placeholder="Website" className="px-3 py-2 border rounded-lg" />
                    </div>
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => handleSave(['full_name', 'company_name', 'contact_number', 'website'])}
                      className="px-6 py-2 bg-emerald-600 text-white rounded-lg font-semibold"
                    >
                      Save Business Info
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Documents */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
              <div className="bg-emerald-50 px-6 py-4 border-b flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800">Business Documents</h2>
                <button
                  type="button"
                  onClick={() => setEditSection(editSection === 'documents' ? null : 'documents')}
                  className="px-4 py-1.5 bg-white text-emerald-600 rounded-lg border border-emerald-200 text-sm font-medium"
                >
                  {editSection === 'documents' ? 'Cancel' : 'Edit'}
                </button>
              </div>
              <div className="p-6">
                {editSection !== 'documents' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div><p className="text-xs text-gray-500">GST Number</p><p className="font-semibold">{userData.gst_number || 'N/A'}</p></div>
                    <div><p className="text-xs text-gray-500">PAN Number</p><p className="font-semibold">{userData.pan_number || 'N/A'}</p></div>
                    <div><p className="text-xs text-gray-500">Aadhar Number</p><p className="font-semibold">{userData.aadhar_number || 'N/A'}</p></div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <input type="text" value={editForm.gst_number || ''} onChange={(e) => setEditForm((p: any) => ({ ...p, gst_number: e.target.value }))} placeholder="GST Number" className="px-3 py-2 border rounded-lg" />
                      <input type="text" value={editForm.pan_number || ''} onChange={(e) => setEditForm((p: any) => ({ ...p, pan_number: e.target.value }))} placeholder="PAN Number" className="px-3 py-2 border rounded-lg" />
                      <input type="text" value={editForm.aadhar_number || ''} onChange={(e) => setEditForm((p: any) => ({ ...p, aadhar_number: e.target.value }))} placeholder="Aadhar Number" className="px-3 py-2 border rounded-lg" />
                    </div>
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => handleSave(['gst_number', 'pan_number', 'aadhar_number'])}
                      className="px-6 py-2 bg-emerald-600 text-white rounded-lg font-semibold"
                    >
                      Save Documents
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Bank Details */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
              <div className="bg-emerald-50 px-6 py-4 border-b flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800">Bank Details</h2>
                <button
                  type="button"
                  onClick={() => setEditSection(editSection === 'bank' ? null : 'bank')}
                  className="px-4 py-1.5 bg-white text-emerald-600 rounded-lg border border-emerald-200 text-sm font-medium"
                >
                  {editSection === 'bank' ? 'Cancel' : 'Edit'}
                </button>
              </div>
              <div className="p-6">
                {editSection !== 'bank' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div><p className="text-xs text-gray-500">Bank Name</p><p className="font-semibold">{userData.bank_name || 'N/A'}</p></div>
                    <div><p className="text-xs text-gray-500">Account Holder</p><p className="font-semibold">{userData.name_as_per_bank || 'N/A'}</p></div>
                    <div><p className="text-xs text-gray-500">Account Number</p><p className="font-semibold">{maskAccountNumber(userData.account_number)}</p></div>
                    <div><p className="text-xs text-gray-500">IFSC Code</p><p className="font-semibold">{userData.ifsc_code || 'N/A'}</p></div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <input type="text" value={editForm.bank_name || ''} onChange={(e) => setEditForm((p: any) => ({ ...p, bank_name: e.target.value }))} placeholder="Bank Name" className="px-3 py-2 border rounded-lg" />
                      <input type="text" value={editForm.name_as_per_bank || ''} onChange={(e) => setEditForm((p: any) => ({ ...p, name_as_per_bank: e.target.value }))} placeholder="Name as per Bank" className="px-3 py-2 border rounded-lg" />
                      <input type="text" value={editForm.account_number || ''} onChange={(e) => setEditForm((p: any) => ({ ...p, account_number: e.target.value }))} placeholder="Account Number" className="px-3 py-2 border rounded-lg" />
                      <input type="text" value={editForm.ifsc_code || ''} onChange={(e) => setEditForm((p: any) => ({ ...p, ifsc_code: e.target.value }))} placeholder="IFSC Code" className="px-3 py-2 border rounded-lg" />
                    </div>
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => handleSave(['bank_name', 'name_as_per_bank', 'account_number', 'ifsc_code'])}
                      className="px-6 py-2 bg-emerald-600 text-white rounded-lg font-semibold"
                    >
                      Save Bank Details
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VendorProfilePage;
