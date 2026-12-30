import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

interface AddressSelectionModalProps {
  show: boolean;
  loading: boolean;
  addresses: any[];
  subtitle?: string;
  onClose: () => void;
  onProceed: (address: any) => void;
}

const AddressSelectionModal: React.FC<AddressSelectionModalProps> = ({
  show,
  loading,
  addresses,
  subtitle = 'Choose where you want your physical items delivered',
  onClose,
  onProceed,
}) => {
  const navigate = useNavigate();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  if (!show) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-gradient-to-r from-green-500 to-green-600 text-white p-6 rounded-t-2xl">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold">Select Delivery Address</h3>
              <p className="text-green-100 text-sm mt-1">{subtitle}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            >
              ✕
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4" />
            <p className="text-gray-600">Loading your addresses...</p>
          </div>
        ) : addresses.length === 0 ? (
          <div className="p-8 text-center">
            <h4 className="text-lg font-semibold text-gray-900 mb-2">No Saved Addresses</h4>
            <p className="text-gray-600 mb-4">Please add a delivery address to continue</p>
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('/profile/customer');
              }}
              className="px-6 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700"
            >
              Add New Address
            </button>
          </div>
        ) : (
          <div className="p-6 space-y-4">
            {addresses.map((address, index) => (
              <div
                key={address.id || index}
                onClick={() => setSelectedIndex(index)}
                className={`p-4 border-2 rounded-xl cursor-pointer transition-all ${
                  selectedIndex === index
                    ? 'border-green-500 bg-green-50'
                    : 'border-gray-200 hover:border-green-300 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 ${
                      selectedIndex === index ? 'border-green-600 bg-green-600' : 'border-gray-300'
                    }`}
                  >
                    {selectedIndex === index && (
                      <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h5 className="font-semibold text-gray-900 capitalize">{address.address_type || 'Home'}</h5>
                      {address.is_default && (
                        <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs font-medium rounded">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-700">{address.full_name || 'No name'}</p>
                    <p className="text-sm text-gray-600">
                      {address.address_line1}
                      {address.address_line2 ? `, ${address.address_line2}` : ''}
                    </p>
                    <p className="text-sm text-gray-600">
                      {address.city}, {address.state} - {address.postal_code}
                    </p>
                    <p className="text-sm text-gray-600">{address.country}</p>
                    <p className="text-sm text-gray-600 mt-1">
                      <span className="font-medium">Phone:</span>{' '}
                      {address.contact_number || address.phone || 'Not provided'}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="sticky bottom-0 bg-white border-t p-6 rounded-b-2xl">
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedIndex === null}
              onClick={() => selectedIndex !== null && onProceed(addresses[selectedIndex])}
              className={`flex-1 py-3 font-semibold rounded-lg ${
                selectedIndex !== null
                  ? 'bg-green-600 text-white hover:bg-green-700'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              Proceed to Payment
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddressSelectionModal;
