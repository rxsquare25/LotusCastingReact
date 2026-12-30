import React, { useEffect, useState } from 'react';
import { authUtils } from '../services/authApi';
import { crudAPI } from '../services/api';
import { runtimeConfig } from '../config/runtime';
import { useToast } from '../context/ToastContext';

interface UploadedFileItem {
  filename: string;
  original_name: string;
  file_size: number;
  file_type: string;
  url: string;
  uploaded_at: string;
}

const INTEREST_OPTIONS = [
  { value: 'gold-molds', label: 'Gold Molds' },
  { value: 'gold-designs', label: 'Gold Designs (CAD/3D Model)' },
  { value: 'silver-molds', label: 'Silver Molds' },
  { value: 'silver-designs', label: 'Silver Designs (CAD/3D Model)' },
];

const MATERIAL_OPTIONS = [
  { value: '10k-gold', label: '10K Gold' },
  { value: '14k-gold', label: '14K Gold' },
  { value: '18k-gold', label: '18K Gold' },
  { value: '22k-gold', label: '22K Gold' },
  { value: 'sterling-silver', label: 'Sterling Silver' },
  { value: 'platinum', label: 'Platinum' },
  { value: 'other', label: 'Other' },
];

const DESIGN_SOURCE_OPTIONS = [
  { value: 'physical-sample', label: 'I have a physical sample/master model' },
  { value: 'cad-file', label: 'I have a 3D CAD file' },
  { value: 'sketch', label: 'I have a sketch/2D drawing' },
  { value: 'photo', label: 'I have a photo/reference image' },
  { value: 'custom-design', label: 'I need custom design from your team' },
];

const QUANTITY_OPTIONS = [
  { value: 'single', label: 'Single Piece' },
  { value: 'small-batch', label: 'Small Batch (2-5 units)' },
  { value: 'medium-batch', label: 'Medium Batch (6-20 units)' },
  { value: 'large-batch', label: 'Large Batch (21-50 units)' },
  { value: 'bulk', label: 'Bulk Order (50+ units)' },
];

const TIMELINE_OPTIONS = [
  { value: 'urgent', label: 'Urgent (1-2 weeks)' },
  { value: 'standard', label: 'Standard (3-4 weeks)' },
  { value: 'flexible', label: 'Flexible (1-2 months)' },
  { value: 'no-rush', label: 'No rush, just gathering quotes' },
];

const formatFileSize = (bytes: number): string => {
  if (!bytes) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
};

const EnquiryPage: React.FC = () => {
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    interests: [] as string[],
    material: '',
    designSource: '',
    quantity: '',
    additionalDetails: '',
    timeline: '',
  });
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFileItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);

  useEffect(() => {
    const user = authUtils.getCurrentUser();
    if (user) {
      setForm((prev) => ({
        ...prev,
        name: user.name || user.full_name || '',
        email: user.email || '',
        phone: user.phone || user.phone_number || '',
        company: user.company || user.business_name || '',
      }));
    }
  }, []);

  const toggleInterest = (val: string) => {
    setForm((prev) => ({
      ...prev,
      interests: prev.interests.includes(val)
        ? prev.interests.filter((item) => item !== val)
        : [...prev.interests, val],
    }));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;

    const invalidFiles = files.filter((file) => file.size > 10 * 1024 * 1024);
    if (invalidFiles.length > 0) {
      showToast(
        'File Too Large',
        `Exceeds 10MB limit: ${invalidFiles.map((f) => f.name).join(', ')}`,
        'warning'
      );
      e.target.value = '';
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      files.forEach((file) => formData.append('images', file));

      const token = localStorage.getItem('authToken') || localStorage.getItem('token') || '';
      const base = runtimeConfig.backendBase.endsWith('/')
        ? runtimeConfig.backendBase
        : `${runtimeConfig.backendBase}/`;
      const uploadEndpoint = `${base}upload-images`.replace('/website/', '/dashboard/');

      const response = await fetch(uploadEndpoint, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Upload failed with status: ${response.status}`);
      }

      const result = await response.json();
      if (result.success && result.data && Array.isArray(result.data.images)) {
        const today = new Date().toISOString().split('T')[0];
        const newFiles: UploadedFileItem[] = result.data.images.map((img: any) => ({
          filename: img.storedName,
          original_name: img.originalName,
          file_size: img.size,
          file_type: files.find((f) => f.name === img.originalName)?.type || 'application/octet-stream',
          url: img.url,
          uploaded_at: today,
        }));
        setUploadedFiles((prev) => [...prev, ...newFiles]);
        showToast('Uploaded', `${newFiles.length} file(s) uploaded successfully!`, 'success');
      } else {
        throw new Error(result.message || 'Upload failed - no data returned');
      }
    } catch (error: any) {
      showToast('Upload Failed', error.message || 'Error uploading files', 'error');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const removeFile = (index: number) => {
    if (window.confirm('Are you sure you want to remove this file?')) {
      setUploadedFiles((prev) => prev.filter((_, idx) => idx !== index));
    }
  };

  const clearAllFiles = () => {
    if (window.confirm('Are you sure you want to remove all uploaded files?')) {
      setUploadedFiles([]);
    }
  };

  const validateForm = (): string[] => {
    const errors: string[] = [];
    if (!form.name.trim()) errors.push('Full Name is required');
    if (!form.company.trim()) errors.push('Company/User Name is required');
    if (!form.email.trim()) errors.push('Email Address is required');
    if (!form.phone.trim()) errors.push('Phone Number is required');
    if (form.interests.length === 0) errors.push('Please select at least one interest');
    if (!form.material) errors.push('Material is required');
    if (!form.designSource) errors.push('Design Source is required');

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (form.email && !emailRegex.test(form.email)) {
      errors.push('Please enter a valid email address');
    }

    const phoneRegex = /^[+]?[1-9][\d]{0,15}$/;
    if (form.phone && !phoneRegex.test(form.phone.replace(/[\s\-()]/g, ''))) {
      errors.push('Please enter a valid phone number');
    }
    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors = validateForm();
    if (errors.length > 0) {
      showToast('Validation Error', errors[0], 'warning');
      return;
    }

    if (isUploading) {
      showToast('Please Wait', 'Please wait for files to finish uploading before submitting', 'info');
      return;
    }

    setIsSubmitting(true);
    try {
      const currentUserId = authUtils.getUserId();
      const authenticated = authUtils.isAuthenticated();

      const response = await crudAPI.doAll({
        action: 'insert',
        table: 'enquiriesform',
        data: {
          user_id: currentUserId || null,
          name: form.name.trim(),
          company: form.company.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          interests: JSON.stringify(form.interests),
          material: form.material,
          design_source: form.designSource,
          quantity: form.quantity || null,
          additional_details: form.additionalDetails.trim() || null,
          timeline: form.timeline || null,
          files: uploadedFiles.length > 0 ? JSON.stringify(uploadedFiles) : null,
          status: 'pending',
          is_guest: authenticated ? 0 : 1,
        },
      });

      if (response.data?.success) {
        setShowSuccessMessage(true);
        const user = authUtils.getCurrentUser();
        setForm({
          name: user?.name || user?.full_name || '',
          company: user?.company || user?.business_name || '',
          email: user?.email || '',
          phone: user?.phone || user?.phone_number || '',
          interests: [],
          material: '',
          designSource: '',
          quantity: '',
          additionalDetails: '',
          timeline: '',
        });
        setUploadedFiles([]);
      } else {
        throw new Error(response.data?.message || 'Failed to submit enquiry');
      }
    } catch (error: any) {
      showToast('Submission Failed', error.message || 'Please try again', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const imgBase = runtimeConfig.imgURL.replace(/\/$/, '');

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full mb-4 shadow-lg">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
          </div>
          <h1 className="text-4xl font-bold text-gray-800 mb-3">Product Enquiry</h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Have questions about our gold &amp; silver molds and designs? We&apos;d love to help!
          </p>
        </div>

        {/* Form Container */}
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
            <div className="bg-gradient-to-r from-green-600 to-emerald-700 px-6 py-4">
              <h2 className="text-xl font-bold text-white">Enquiry Form</h2>
              <p className="text-green-100 text-sm">
                Fill in the details below and we&apos;ll get back to you soon
              </p>
            </div>

            <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-8">
              {/* Personal Information */}
              <div className="space-y-6">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-3">
                    <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-800">Personal Information</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">Full Name *</label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200"
                        placeholder="Enter your full name"
                      />
                      <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                        <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                          />
                        </svg>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">Company/User Name *</label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={form.company}
                        onChange={(e) => setForm({ ...form, company: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200"
                        placeholder="Enter your company/user name"
                      />
                      <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                        <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                          />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">Email Address *</label>
                    <div className="relative">
                      <input
                        type="email"
                        required
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200"
                        placeholder="Enter your email"
                      />
                      <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                        <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                          />
                        </svg>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">Phone Number *</label>
                    <div className="relative">
                      <input
                        type="tel"
                        required
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200"
                        placeholder="Enter your phone number"
                      />
                      <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                        <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                          />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Project Details */}
              <div className="border-t border-gray-200 pt-8">
                <div className="flex items-center mb-6">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-3">
                    <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-800">Project Details</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-3">I&apos;m interested in *</label>
                      <div className="space-y-3 bg-gray-50 p-4 rounded-lg">
                        {INTEREST_OPTIONS.map((interest) => (
                          <label key={interest.value} className="flex items-start group cursor-pointer">
                            <input
                              type="checkbox"
                              checked={form.interests.includes(interest.value)}
                              onChange={() => toggleInterest(interest.value)}
                              className="mt-1 rounded border-gray-300 text-green-600 focus:ring-green-500 transition-all duration-200"
                            />
                            <span className="ml-3 text-sm text-gray-700 group-hover:text-green-600 transition-colors">
                              {interest.label}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Material for Final Jewelry *
                      </label>
                      <select
                        required
                        value={form.material}
                        onChange={(e) => setForm({ ...form, material: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200"
                      >
                        <option value="">Select material</option>
                        {MATERIAL_OPTIONS.map((material) => (
                          <option key={material.value} value={material.value}>
                            {material.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Design Source *</label>
                      <select
                        required
                        value={form.designSource}
                        onChange={(e) => setForm({ ...form, designSource: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200"
                      >
                        <option value="">Select design source</option>
                        {DESIGN_SOURCE_OPTIONS.map((source) => (
                          <option key={source.value} value={source.value}>
                            {source.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Quantity Required</label>
                      <select
                        value={form.quantity}
                        onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200"
                      >
                        <option value="">Select quantity</option>
                        {QUANTITY_OPTIONS.map((quantity) => (
                          <option key={quantity.value} value={quantity.value}>
                            {quantity.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* File Upload */}
                <div className="mt-6">
                  <label className="block text-sm font-medium text-gray-700 mb-3">Upload Design Images</label>
                  <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-green-400 transition-all duration-300">
                    <div className="mb-4">
                      <svg className="w-12 h-12 text-gray-400 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                        />
                      </svg>
                    </div>
                    <div className="mb-4">
                      <label
                        htmlFor="file-upload"
                        className="cursor-pointer inline-flex items-center px-4 py-2.5 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-medium rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all duration-300 shadow-md hover:shadow-lg"
                      >
                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                          />
                        </svg>
                        {isUploading ? 'Uploading...' : 'Select Images'}
                      </label>
                      <input
                        id="file-upload"
                        type="file"
                        multiple
                        accept="image/*,.pdf,.doc,.docx,.zip,.rar,.stl,.obj,.3ds,.cad,.dwg,.dxf"
                        className="hidden"
                        onChange={handleFileUpload}
                        disabled={isUploading}
                      />
                    </div>
                    <p className="text-sm text-gray-500 mb-2">Upload images</p>
                    <p className="text-xs text-gray-400">Maximum file size: 10MB per file. Supported formats: JPG, PNG</p>
                  </div>

                  {isUploading && (
                    <div className="mt-4 flex items-center justify-center gap-2 text-green-600">
                      <div className="animate-spin h-5 w-5 rounded-full border-b-2 border-green-600" />
                      <span className="text-sm font-medium">Uploading files to server...</span>
                    </div>
                  )}

                  {uploadedFiles.length > 0 && (
                    <div className="mt-6">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-sm font-medium text-gray-700">
                          Uploaded Files ({uploadedFiles.length})
                        </h4>
                        <button
                          type="button"
                          onClick={clearAllFiles}
                          className="text-xs text-red-600 hover:text-red-800 font-medium"
                        >
                          Clear All
                        </button>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {uploadedFiles.map((file, index) => (
                          <div key={`${file.filename}-${index}`} className="relative group">
                            {file.file_type?.startsWith('image/') ? (
                              <div className="aspect-square rounded-lg overflow-hidden border-2 border-gray-200 hover:border-green-400 transition-colors">
                                <img
                                  src={`${imgBase}${file.url}`}
                                  alt={file.original_name}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            ) : (
                              <div className="aspect-square rounded-lg overflow-hidden border-2 border-gray-200 hover:border-green-400 transition-colors bg-gray-50 flex items-center justify-center">
                                <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                  />
                                </svg>
                              </div>
                            )}

                            <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white p-2 text-xs">
                              <p className="truncate font-medium">{file.original_name}</p>
                              <p className="text-gray-300">{formatFileSize(file.file_size)}</p>
                            </div>

                            <button
                              type="button"
                              onClick={() => removeFile(index)}
                              className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Additional Details */}
                <div className="mt-6">
                  <label className="block text-sm font-medium text-gray-700 mb-3">Additional Details</label>
                  <textarea
                    rows={4}
                    value={form.additionalDetails}
                    onChange={(e) => setForm({ ...form, additionalDetails: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200"
                    placeholder="Describe your design requirements, dimensions, special features, etc."
                  />
                </div>

                {/* Timeline */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Desired Timeline</label>
                    <select
                      value={form.timeline}
                      onChange={(e) => setForm({ ...form, timeline: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200"
                    >
                      <option value="">Select timeline</option>
                      {TIMELINE_OPTIONS.map((timeline) => (
                        <option key={timeline.value} value={timeline.value}>
                          {timeline.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className="flex justify-center pt-6">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-8 py-3.5 bg-gradient-to-r from-green-600 to-emerald-700 text-white font-semibold rounded-xl shadow-lg hover:from-green-700 hover:to-emerald-800 hover:shadow-xl active:scale-[0.98] transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed flex items-center"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Enquiry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Success Modal */}
      {showSuccessMessage && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-green-200 shadow-2xl max-w-sm p-6 text-center">
            <div className="w-16 h-16 bg-gradient-to-r from-green-100 to-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4 shadow-md">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Enquiry Submitted!</h3>
            <p className="text-sm text-gray-600 mb-6">
              Thank you for your interest. We&apos;ll contact you within 24 hours.
            </p>
            <button
              type="button"
              onClick={() => setShowSuccessMessage(false)}
              className="w-full bg-gradient-to-r from-green-600 to-emerald-700 text-white font-semibold py-3 px-4 rounded-xl hover:from-green-700 hover:to-emerald-800 transition-all duration-300 shadow-md"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default EnquiryPage;
