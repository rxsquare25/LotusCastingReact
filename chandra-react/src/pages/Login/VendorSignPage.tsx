import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import OTPModal from '../../components/OTPModal';
import { authAPI, authUtils } from '../../services/authApi';

const VendorSignPage: React.FC = () => {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [gender, setGender] = useState('');
  const [email, setEmail] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [aadharNumber, setAadharNumber] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');

  const [emailVerified, setEmailVerified] = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [emailOtpLoading, setEmailOtpLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isEmailValid = authUtils.validateEmail(email);

  const sendEmailOTP = async () => {
    if (!isEmailValid) return;
    setEmailOtpLoading(true);
    setError('');
    try {
      await authAPI.sendOTP({ email, type: 'email' });
      setShowOtpModal(true);
    } catch (err: any) {
      setError(err.message || 'Failed to send OTP');
    } finally {
      setEmailOtpLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!emailVerified) {
      setError('Please verify your email address first.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await authAPI.register({
        user_type: 'vendor',
        full_name: fullName,
        gender,
        email,
        contact_number: contactNumber,
        password,
        company_name: companyName,
        website: websiteUrl,
        gst_number: gstNumber,
        pan_number: panNumber,
        aadhar_number: aadharNumber,
        bank_name: bankName,
        account_number: accountNumber,
        ifsc_code: ifscCode,
      });
      navigate(
        `/Login/login?message=${encodeURIComponent('Vendor registration submitted! Pending admin approval.')}&prefill_email=${encodeURIComponent(email)}&prefill_role=vendor`
      );
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <div
        className="hidden lg:flex lg:flex-1 lg:items-center lg:justify-center bg-gradient-to-br from-blue-500 to-blue-700 p-8 relative overflow-hidden bg-cover bg-center"
        style={{
          backgroundImage:
            'url(https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1974&q=80)',
        }}
      >
        <div className="absolute inset-0 bg-black/40" />
        <div className="relative z-10 text-center text-white">
          <h1 className="text-4xl font-bold mb-4">Grow Your Business</h1>
          <p className="text-xl opacity-90">Join our platform as a vendor and reach more customers</p>
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 overflow-y-auto">
        <div className="mx-auto w-full max-w-4xl">
          <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-100">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Register as Vendor</h2>
              <p className="mt-2 text-sm text-gray-600">
                Or{' '}
                <button type="button" onClick={() => navigate('/Login/login')} className="font-medium text-blue-600 hover:text-blue-500">
                  sign in to existing account
                </button>
              </p>
            </div>

            {showOtpModal && (
              <OTPModal
                email={email}
                otpType="email"
                onClose={() => setShowOtpModal(false)}
                onVerified={() => setEmailVerified(true)}
              />
            )}

            <form className="space-y-6" onSubmit={handleSubmit}>
              {error && <div className="rounded-lg bg-red-50 p-4 border border-red-200 text-sm text-red-800">{error}</div>}

              <div className="border-b border-gray-200 pb-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Basic Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full Name *"
                    className="px-3 py-2 border border-gray-300 rounded-lg"
                  />
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg"
                  >
                    <option value="">Select Gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                  <div className="flex space-x-2">
                    <input
                      type="email"
                      required
                      disabled={emailVerified}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email *"
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg disabled:bg-gray-100"
                    />
                    {!emailVerified ? (
                      <button
                        type="button"
                        disabled={!isEmailValid || emailOtpLoading}
                        onClick={sendEmailOTP}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm disabled:opacity-50"
                      >
                        {emailOtpLoading ? 'Sending...' : 'Verify'}
                      </button>
                    ) : (
                      <span className="px-4 py-2 bg-green-100 text-green-700 rounded-lg text-sm">Verified</span>
                    )}
                  </div>
                  <input
                    type="tel"
                    required
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="Contact Number *"
                    className="px-3 py-2 border border-gray-300 rounded-lg"
                  />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password *"
                    className="px-3 py-2 border border-gray-300 rounded-lg"
                  />
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm Password *"
                    className="px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="border-b border-gray-200 pb-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Business &amp; Documents</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Company / Store Name *"
                    className="px-3 py-2 border border-gray-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="Website (optional)"
                    className="px-3 py-2 border border-gray-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={gstNumber}
                    onChange={(e) => setGstNumber(e.target.value)}
                    placeholder="GST Number"
                    className="px-3 py-2 border border-gray-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={panNumber}
                    onChange={(e) => setPanNumber(e.target.value)}
                    placeholder="PAN Number"
                    className="px-3 py-2 border border-gray-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={aadharNumber}
                    onChange={(e) => setAadharNumber(e.target.value)}
                    placeholder="Aadhar Number"
                    className="px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">Bank Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="Bank Name"
                    className="px-3 py-2 border border-gray-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="Account Number"
                    className="px-3 py-2 border border-gray-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={ifscCode}
                    onChange={(e) => setIfscCode(e.target.value)}
                    placeholder="IFSC Code"
                    className="px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg font-semibold hover:from-blue-600 hover:to-blue-700 disabled:opacity-50"
              >
                {loading ? 'Submitting...' : 'Register as Vendor'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VendorSignPage;
