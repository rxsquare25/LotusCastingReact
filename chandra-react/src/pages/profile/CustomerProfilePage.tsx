import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI, authUtils } from '../../services/authApi';
import { crudAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';

const CustomerProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [userData, setUserData] = useState<any>(null);
  const [addresses, setAddresses] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editPersonal, setEditPersonal] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [editForm, setEditForm] = useState({ full_name: '', contact_number: '', gender: '' });

  const [showAddressModal, setShowAddressModal] = useState(false);
  const [isEditingAddr, setIsEditingAddr] = useState(false);
  const [savingAddr, setSavingAddr] = useState(false);
  const [addrForm, setAddrForm] = useState({
    id: '',
    full_name: '',
    contact_number: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'India',
    address_type: 'home',
    is_default: false,
  });

  const parseAddresses = (raw: any) => {
    try {
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      const arr = Array.isArray(parsed) ? parsed : [];
      return arr.map((a, idx) => ({ ...a, id: a.id || `addr_${Date.now()}_${idx}` }));
    } catch {
      return [];
    }
  };

  useEffect(() => {
    const load = async () => {
      if (!authUtils.isAuthenticated()) {
        setIsLoading(false);
        return;
      }
      const cached = authUtils.getCurrentUser();
      if (cached) {
        setUserData(cached);
        setEditForm({
          full_name: cached.full_name || '',
          contact_number: cached.contact_number || '',
          gender: cached.gender || '',
        });
        setAddresses(parseAddresses(cached.addresses));
      }
      try {
        const res = await crudAPI.getRecords('users', { id: cached.id, is_deleted: 0 });
        if (res?.success && res.data?.[0]) {
          const fresh = res.data[0];
          setUserData(fresh);
          authUtils.storeAuthData({ user: fresh });
          setEditForm({
            full_name: fresh.full_name || '',
            contact_number: fresh.contact_number || '',
            gender: fresh.gender || '',
          });
          setAddresses(parseAddresses(fresh.addresses));
        }
      } catch {}
      setIsLoading(false);
    };
    load();
  }, []);

  const updatePersonalInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdating(true);
    try {
      const res = await crudAPI.updateRecord('users', editForm, { id: userData.id });
      if (res.success) {
        const updated = { ...userData, ...editForm };
        setUserData(updated);
        authUtils.storeAuthData({ user: updated });
        setEditPersonal(false);
        showToast('Success', 'Personal information updated!', 'success');
      }
    } catch (err: any) {
      showToast('Error', err.message || 'Update failed', 'error');
    } finally {
      setUpdating(false);
    }
  };

  const persistAddresses = async (updatedList: any[]) => {
    const jsonStr = JSON.stringify(updatedList);
    const res = await crudAPI.updateRecord('users', { addresses: jsonStr }, { id: userData.id });
    if (res.success) {
      const updatedUser = { ...userData, addresses: jsonStr };
      setUserData(updatedUser);
      setAddresses(updatedList);
      authUtils.storeAuthData({ user: updatedUser });
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAddr(true);
    try {
      let nextList = [...addresses];
      if (isEditingAddr) {
        nextList = nextList.map((a) => (a.id === addrForm.id ? { ...addrForm } : a));
      } else {
        nextList.push({
          ...addrForm,
          id: `addr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          created_at: new Date().toISOString(),
        });
      }
      if (addrForm.is_default || nextList.length === 1) {
        const targetId = isEditingAddr ? addrForm.id : nextList[nextList.length - 1].id;
        nextList = nextList.map((a) => ({ ...a, is_default: a.id === targetId }));
      }
      await persistAddresses(nextList);
      setShowAddressModal(false);
      showToast('Success', isEditingAddr ? 'Address updated!' : 'Address added!', 'success');
    } catch (err: any) {
      showToast('Error', err.message || 'Failed to save address', 'error');
    } finally {
      setSavingAddr(false);
    }
  };

  const handleDeleteAddress = async (addrId: string) => {
    if (!confirm('Delete this address?')) return;
    let nextList = addresses.filter((a) => a.id !== addrId);
    if (nextList.length > 0 && !nextList.some((a) => a.is_default)) {
      nextList[0].is_default = true;
    }
    await persistAddresses(nextList);
    showToast('Deleted', 'Address removed', 'info');
  };

  const handleSetDefault = async (addrId: string) => {
    const nextList = addresses.map((a) => ({ ...a, is_default: a.id === addrId }));
    await persistAddresses(nextList);
    showToast('Updated', 'Default address updated', 'success');
  };

  const handleLogout = async () => {
    await authAPI.logout();
    navigate('/Login/login');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center py-20 bg-gradient-to-br from-green-50 to-emerald-50">
        <div className="animate-spin rounded-full h-14 w-14 border-4 border-emerald-500 border-t-transparent mb-4" />
        <p className="text-gray-600">Loading your profile...</p>
      </div>
    );
  }

  if (!authUtils.isAuthenticated() || !userData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-emerald-50 p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 text-center max-w-md w-full">
          <h2 className="text-2xl font-bold text-gray-900 mb-3">Access Required</h2>
          <p className="text-gray-600 mb-6">Please log in to view your profile information</p>
          <button
            type="button"
            onClick={() => navigate('/Login/login')}
            className="w-full bg-gradient-to-r from-emerald-500 to-green-600 text-white py-3 rounded-xl font-semibold"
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
        {/* Header Card */}
        <div className="bg-gradient-to-r from-emerald-600 to-green-600 rounded-2xl shadow-xl p-6 md:p-8 mb-8 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-full bg-white/20 border-2 border-white/30 flex items-center justify-center text-2xl font-bold">
              {(userData.full_name || 'U')[0].toUpperCase()}
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold">{userData.full_name || 'Welcome!'}</h1>
              <p className="text-emerald-100">{userData.email}</p>
            </div>
          </div>
          <div className="bg-white/20 rounded-xl px-5 py-3 border border-white/30">
            <p className="text-emerald-100 text-xs mb-1">Account Type</p>
            <span className="font-semibold capitalize">{userData.user_type || 'customer'}</span>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar */}
          <div className="lg:w-1/4">
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden sticky top-24 p-4 space-y-2">
              <button
                type="button"
                onClick={() => navigate('/orders/customerorder')}
                className="w-full text-left flex items-center justify-between px-4 py-3 rounded-xl border text-gray-700 hover:bg-gray-50"
              >
                <span>MY ORDERS</span>
                <span>&gt;</span>
              </button>
              <button
                type="button"
                className="w-full text-left flex items-center justify-between px-4 py-3 rounded-xl border bg-emerald-50 text-emerald-700 border-emerald-200 font-medium"
              >
                <span>PROFILE</span>
                <span>&gt;</span>
              </button>
              <div className="pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full py-3 bg-red-50 text-red-700 rounded-xl hover:bg-red-100 font-semibold"
                >
                  Logout
                </button>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:w-3/4 space-y-6">
            {/* Personal Information */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 px-6 py-5 border-b border-gray-200 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-800">Personal Information</h2>
                  <p className="text-gray-600 text-sm">Manage your basic profile details</p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditPersonal((p) => !p)}
                  className="px-5 py-2 bg-white text-emerald-600 rounded-xl border border-emerald-200 font-medium"
                >
                  {editPersonal ? 'Cancel' : 'Edit'}
                </button>
              </div>

              <div className="p-6">
                {!editPersonal ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <p className="text-xs text-gray-500">Full Name</p>
                      <p className="font-semibold text-gray-800 text-lg">{userData.full_name || 'Not provided'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Email Address</p>
                      <p className="font-semibold text-gray-800 text-lg">{userData.email}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Phone Number</p>
                      <p className="font-semibold text-gray-800 text-lg">{userData.contact_number || 'Not provided'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Gender</p>
                      <p className="font-semibold text-gray-800 text-lg capitalize">{userData.gender || 'Not provided'}</p>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={updatePersonalInfo} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Full Name *</label>
                        <input
                          type="text"
                          required
                          value={editForm.full_name}
                          onChange={(e) => setEditForm((p) => ({ ...p, full_name: e.target.value }))}
                          className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Phone Number</label>
                        <input
                          type="text"
                          value={editForm.contact_number}
                          onChange={(e) => setEditForm((p) => ({ ...p, contact_number: e.target.value }))}
                          className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Gender</label>
                        <select
                          value={editForm.gender}
                          onChange={(e) => setEditForm((p) => ({ ...p, gender: e.target.value }))}
                          className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl"
                        >
                          <option value="">Select Gender</option>
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={updating}
                      className="px-6 py-2.5 bg-emerald-600 text-white rounded-xl font-semibold disabled:opacity-50"
                    >
                      {updating ? 'Saving...' : 'Save Changes'}
                    </button>
                  </form>
                )}
              </div>
            </div>

            {/* Saved Addresses */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 px-6 py-5 border-b border-gray-200 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-800">Saved Addresses</h2>
                  <p className="text-gray-600 text-sm">Manage delivery addresses for CAM &amp; physical orders</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditingAddr(false);
                    setAddrForm({
                      id: '',
                      full_name: userData.full_name || '',
                      contact_number: userData.contact_number || '',
                      address_line1: '',
                      address_line2: '',
                      city: '',
                      state: '',
                      postal_code: '',
                      country: 'India',
                      address_type: 'home',
                      is_default: addresses.length === 0,
                    });
                    setShowAddressModal(true);
                  }}
                  className="px-5 py-2 bg-emerald-600 text-white rounded-xl font-medium hover:bg-emerald-700"
                >
                  + Add Address
                </button>
              </div>

              <div className="p-6">
                {addresses.length === 0 ? (
                  <p className="text-gray-500 text-center py-6">No saved addresses yet.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {addresses.map((addr) => (
                      <div
                        key={addr.id}
                        className={`p-4 border-2 rounded-xl ${
                          addr.is_default ? 'border-emerald-500 bg-emerald-50/30' : 'border-gray-200'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold uppercase px-2 py-0.5 rounded bg-gray-100 text-gray-700">
                            {addr.address_type || 'home'}
                          </span>
                          {addr.is_default && (
                            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-700">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="font-semibold text-gray-900">{addr.full_name}</p>
                        <p className="text-sm text-gray-600">
                          {addr.address_line1}
                          {addr.address_line2 ? `, ${addr.address_line2}` : ''}
                        </p>
                        <p className="text-sm text-gray-600">
                          {addr.city}, {addr.state} - {addr.postal_code}
                        </p>
                        <p className="text-sm text-gray-600">Phone: {addr.contact_number}</p>
                        <div className="flex gap-3 mt-3 pt-3 border-t border-gray-100 text-xs font-semibold">
                          <button
                            type="button"
                            onClick={() => {
                              setIsEditingAddr(true);
                              setAddrForm(addr);
                              setShowAddressModal(true);
                            }}
                            className="text-emerald-600 hover:underline"
                          >
                            Edit
                          </button>
                          {!addr.is_default && (
                            <button
                              type="button"
                              onClick={() => handleSetDefault(addr.id)}
                              className="text-blue-600 hover:underline"
                            >
                              Set Default
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteAddress(addr.id)}
                            className="text-red-600 hover:underline ml-auto"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add/Edit Address Modal */}
      {showAddressModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowAddressModal(false)}>
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-xl font-bold mb-4">{isEditingAddr ? 'Edit Address' : 'Add New Address'}</h3>
            <form onSubmit={handleSaveAddress} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Full Name *"
                value={addrForm.full_name}
                onChange={(e) => setAddrForm((p) => ({ ...p, full_name: e.target.value }))}
                className="w-full px-3 py-2 border rounded-lg"
              />
              <input
                type="text"
                required
                placeholder="Contact Number *"
                value={addrForm.contact_number}
                onChange={(e) => setAddrForm((p) => ({ ...p, contact_number: e.target.value }))}
                className="w-full px-3 py-2 border rounded-lg"
              />
              <input
                type="text"
                required
                placeholder="Address Line 1 *"
                value={addrForm.address_line1}
                onChange={(e) => setAddrForm((p) => ({ ...p, address_line1: e.target.value }))}
                className="w-full px-3 py-2 border rounded-lg"
              />
              <input
                type="text"
                placeholder="Address Line 2"
                value={addrForm.address_line2}
                onChange={(e) => setAddrForm((p) => ({ ...p, address_line2: e.target.value }))}
                className="w-full px-3 py-2 border rounded-lg"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="City *"
                  value={addrForm.city}
                  onChange={(e) => setAddrForm((p) => ({ ...p, city: e.target.value }))}
                  className="px-3 py-2 border rounded-lg"
                />
                <input
                  type="text"
                  required
                  placeholder="State *"
                  value={addrForm.state}
                  onChange={(e) => setAddrForm((p) => ({ ...p, state: e.target.value }))}
                  className="px-3 py-2 border rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Postal Code *"
                  value={addrForm.postal_code}
                  onChange={(e) => setAddrForm((p) => ({ ...p, postal_code: e.target.value }))}
                  className="px-3 py-2 border rounded-lg"
                />
                <select
                  value={addrForm.address_type}
                  onChange={(e) => setAddrForm((p) => ({ ...p, address_type: e.target.value }))}
                  className="px-3 py-2 border rounded-lg"
                >
                  <option value="home">Home</option>
                  <option value="work">Work</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={addrForm.is_default}
                  onChange={(e) => setAddrForm((p) => ({ ...p, is_default: e.target.checked }))}
                />
                <span>Set as default address</span>
              </label>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAddressModal(false)} className="flex-1 py-2.5 border rounded-lg">
                  Cancel
                </button>
                <button type="submit" disabled={savingAddr} className="flex-1 py-2.5 bg-emerald-600 text-white rounded-lg font-semibold">
                  {savingAddr ? 'Saving...' : 'Save Address'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerProfilePage;
