import React, { useMemo, useState } from 'react';
import { runtimeConfig } from '../config/runtime';
import { getTaxRateForFile } from '../utils/gst';

export interface FileOption {
  id: string;
  name: string;
  description: string;
  features: string[];
  price: number | null;
  exclusive?: boolean;
  type: 'direct_buy' | 'enquiry_only';
}

interface FileSelectionModalProps {
  show: boolean;
  fileOptions: FileOption[];
  selectedFiles: string[];
  productTitle: string;
  productImage: string;
  selectedMetal?: string;
  selectedDiamond?: string;
  selectedSize?: string;
  totalPrice?: number;
  gstSettings?: any;
  onClose: () => void;
  onToggleFile: (fileId: string, fileType: string) => void;
  onProceed: () => void;
  onAddToCart: () => void;
}

const FileSelectionModal: React.FC<FileSelectionModalProps> = ({
  show,
  fileOptions,
  selectedFiles,
  productTitle,
  productImage,
  selectedMetal,
  selectedDiamond,
  selectedSize,
  totalPrice = 0,
  gstSettings = {},
  onClose,
  onToggleFile,
  onProceed,
  onAddToCart,
}) => {
  const website = runtimeConfig.website.toLowerCase();
  const [expandedDescriptions, setExpandedDescriptions] = useState<Record<string, boolean>>({});

  const toggleDescription = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setExpandedDescriptions((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const hasEnquiryFile = useMemo(
    () => selectedFiles.some((id) => ['casting_model', 'finished_product'].includes(id)),
    [selectedFiles]
  );

  const taxDetails = useMemo(() => {
    let subtotal = 0;
    let totalTax = 0;
    selectedFiles.forEach((fileId) => {
      const option = fileOptions.find((o) => o.id === fileId);
      if (option && option.price) {
        const price = Number(option.price);
        subtotal += price;
        const rate = getTaxRateForFile(fileId, gstSettings);
        if (rate > 0) totalTax += (price * rate) / 100;
      }
    });
    return {
      subtotal,
      tax: Math.round(totalTax),
      total: Math.round(subtotal + totalTax),
    };
  }, [selectedFiles, fileOptions, gstSettings]);

  if (!show) return null;

  const renderOptions = (prefix: string) => (
    <div className="space-y-2">
      {fileOptions.map((option) => {
        const checked = selectedFiles.includes(option.id);
        return (
          <div key={`${prefix}-${option.id}`} className="relative">
            <label
              className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                checked
                  ? 'border-green-500 bg-green-50 shadow-sm'
                  : 'border-gray-200 bg-white hover:border-green-200'
              }`}
              onClick={() => onToggleFile(option.id, option.type)}
            >
              <div
                className={`flex-shrink-0 w-5 h-5 rounded border flex items-center justify-center transition-all mt-0.5 ${
                  checked ? 'bg-green-600 border-green-600' : 'bg-white border-gray-300'
                }`}
              >
                {checked && (
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between mb-1">
                  <h5 className="font-semibold text-gray-900 text-sm truncate">{option.name}</h5>
                  {option.price ? (
                    <div className="px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs font-bold flex-shrink-0 ml-2">
                      ₹{Number(option.price).toLocaleString()}
                    </div>
                  ) : (
                    <div className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs font-bold flex-shrink-0 ml-2">
                      Enquiry
                    </div>
                  )}
                </div>

                {['cam_product', 'stl_file', 'rubber_mold'].includes(option.id) ? (
                  <div>
                    <button
                      type="button"
                      onClick={(e) => toggleDescription(option.id, e)}
                      className="flex items-center gap-1 text-xs text-blue-600 font-bold mb-1 hover:text-blue-700"
                    >
                      View Description
                    </button>
                    {expandedDescriptions[option.id] && (
                      <div className="mt-2 text-xs text-gray-700 bg-gray-50 border border-gray-200 p-2.5 rounded-md whitespace-pre-wrap break-words">
                        {option.description}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-gray-600 mb-1 line-clamp-2">{option.description}</p>
                )}

                <div className="flex flex-wrap gap-1 mt-1">
                  {option.features.map((f) => (
                    <span key={f} className="px-1.5 py-0.5 bg-gray-100 text-gray-700 rounded text-xs">
                      {f}
                    </span>
                  ))}
                </div>

                {option.exclusive && (
                  <div className="mt-1">
                    <span className="text-xs text-orange-600 font-medium">Made to Order</span>
                  </div>
                )}
              </div>
            </label>
          </div>
        );
      })}
      {fileOptions.length === 0 && (
        <div className="text-center py-6">
          <p className="text-gray-500 font-medium text-sm">No files available</p>
          <p className="text-gray-400 text-xs mt-1">Contact us for custom requirements</p>
        </div>
      )}
    </div>
  );

  const renderFooter = () => (
    <div className="sticky bottom-0 bg-white border-t border-gray-200 p-4 shadow-lg">
      {selectedFiles.length > 0 && (
        <div className="mb-3">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs font-medium text-gray-700">Selected:</span>
            <span className="text-sm font-bold text-gray-900">
              {selectedFiles.length} file{selectedFiles.length > 1 ? 's' : ''}
            </span>
          </div>
          {!hasEnquiryFile ? (
            <div className="flex flex-col gap-1 items-end mb-2">
              <div className="flex items-center gap-4 text-xs text-gray-500">
                <span>Subtotal:</span>
                <span>₹{taxDetails.subtotal.toLocaleString()}</span>
              </div>
              {taxDetails.tax > 0 && (
                <div className="flex items-center gap-4 text-xs text-green-600">
                  <span>GST:</span>
                  <span>+ ₹{taxDetails.tax.toLocaleString()}</span>
                </div>
              )}
              <div className="flex items-center gap-4 border-t border-dashed border-gray-200 pt-1 mt-1">
                <span className="text-sm font-bold text-gray-900">Total:</span>
                <span className="text-lg font-bold text-green-600">₹{taxDetails.total.toLocaleString()}</span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-blue-600 font-medium">Enquiry submission required</p>
          )}
        </div>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onClose}
          className="py-2 px-3 border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 text-sm"
        >
          Cancel
        </button>

        {selectedFiles.length > 0 && (
          <button
            type="button"
            onClick={onProceed}
            className={`flex-1 py-2 px-3 font-semibold rounded-lg transition-all shadow-sm text-sm text-white ${
              hasEnquiryFile || website === 'lotusjewel'
                ? 'bg-blue-600 hover:bg-blue-700'
                : 'bg-green-600 hover:bg-green-700'
            }`}
          >
            {hasEnquiryFile || website === 'lotusjewel' ? 'Enquire' : 'Order Now'}
          </button>
        )}

        {selectedFiles.length > 0 && !hasEnquiryFile && website !== 'lotusjewel' && (
          <button
            type="button"
            onClick={onAddToCart}
            className="flex-1 py-2 px-3 border border-blue-600 text-blue-600 font-semibold rounded-lg hover:bg-blue-50 text-sm flex items-center justify-center gap-1"
          >
            Add to Cart
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Right Panel */}
      <div
        className="fixed inset-0 bg-black/50 z-50 hidden lg:flex justify-end items-stretch"
        onClick={onClose}
      >
        <div
          className="w-full max-w-md bg-white shadow-2xl animate-slide-in-right overflow-y-auto flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sticky top-0 bg-gradient-to-r from-green-500 to-green-600 text-white p-4 z-10">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">Select Files</h2>
                <p className="text-green-100 text-xs">Choose files for this product</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-white p-4 border-b border-green-100">
            <div className="flex items-start gap-3">
              {productImage && (
                <img src={productImage} alt={productTitle} className="w-16 h-16 object-cover rounded-lg shadow-sm" />
              )}
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-gray-900 text-sm mb-1 truncate">{productTitle}</h3>
                <div className="grid grid-cols-2 gap-1 text-xs text-gray-600">
                  <span className="truncate">{selectedMetal || 'Metal'}</span>
                  <span className="truncate">{selectedDiamond || 'Diamond'}</span>
                  <span className="truncate">Size {selectedSize || 'Standard'}</span>
                  <span className="text-green-600 font-semibold">₹{totalPrice.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 flex-1">
            <h4 className="text-base font-bold text-gray-900 mb-1">Available File Types</h4>
            <p className="text-xs text-gray-600 mb-3">Select one or more files</p>
            {renderOptions('desktop')}
          </div>

          {renderFooter()}
        </div>
      </div>

      {/* Mobile Bottom Sheet */}
      <div className="fixed inset-0 bg-black/50 z-50 flex lg:hidden" onClick={onClose}>
        <div
          className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl shadow-2xl animate-slide-up overflow-y-auto max-h-[85vh] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sticky top-0 bg-gradient-to-r from-green-500 to-green-600 text-white p-4 z-10 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold">Select Files</h2>
              <p className="text-green-100 text-xs">Choose files for this product</p>
            </div>
            <button type="button" onClick={onClose} className="w-7 h-7 bg-white/20 rounded-full flex items-center justify-center">
              ✕
            </button>
          </div>
          <div className="p-4 flex-1">{renderOptions('mobile')}</div>
          {renderFooter()}
        </div>
      </div>
    </>
  );
};

export default FileSelectionModal;
