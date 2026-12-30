import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import OTPModal from '../../components/OTPModal';
import { authAPI, authUtils } from '../../services/authApi';

const GOOGLE_CLIENT_ID = '543977667420-095rin3j3o6kteip14l47cq8t61i4os3.apps.googleusercontent.com';

const CustomerSignPage: React.FC = () => {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [gender, setGender] = useState('');
  const [email, setEmail] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateVal, setStateVal] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('India');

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

  const handleGoogleSignup = () => {
    const google = (window as any).google;
    if (!google?.accounts?.oauth2) {
      setError('Google Sign-In not loaded. Please refresh the page.');
      return;
    }
    const client = google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: 'https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile',
      callback: async (resp: any) => {
        if (resp.error) return;
        setLoading(true);
        try {
          const userInfo = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${resp.access_token}` },
          }).then((r) => r.json());
          const data = await authAPI.googleLogin({
            google_id: userInfo.sub,
            email: userInfo.email,
            email_verified: true,
            name: userInfo.name,
            full_name: userInfo.name,
            user_type: 'customer',
          });
          authUtils.storeAuthData(data);
          window.dispatchEvent(new Event('user-logged-in'));
          navigate('/profile/customer');
        } catch (err: any) {
          setError(err.message || 'Google signup failed');
        } finally {
          setLoading(false);
        }
      },
    });
    client.requestAccessToken();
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
        user_type: 'customer',
        full_name: fullName,
        gender,
        email,
        contact_number: contactNumber,
        password,
        address_line1: addressLine1,
        address_line2: addressLine2,
        city,
        state: stateVal,
        postal_code: postalCode,
        country,
      });
      navigate(
        `/Login/login?message=${encodeURIComponent('Registration successful! Please sign in.')}&prefill_email=${encodeURIComponent(email)}&prefill_role=customer`
      );
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <div className="hidden lg:flex lg:flex-1 lg:items-center lg:justify-center bg-gradient-to-br from-green-500 to-green-700 p-8 relative overflow-hidden">
        <div className="relative z-10 text-center text-white">
          <h1 className="text-4xl font-bold mb-4">Join Our Community</h1>
          <p className="text-xl opacity-90">Create your customer account and start your journey with us</p>
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 overflow-y-auto">
        <div className="mx-auto w-full max-w-4xl">
          <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-100">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Register as Customer</h2>
              <p className="mt-2 text-sm text-gray-600">
                Or{' '}
                <button type="button" onClick={() => navigate('/Login/login')} className="font-medium text-green-600 hover:text-green-500">
                  sign in to existing account
                </button>
              </p>
            </div>

            <div className="mb-6">
              <button
                type="button"
                onClick={handleGoogleSignup}
                disabled={loading}
                className="w-full flex justify-center items-center py-3 px-4 border border-gray-300 rounded-lg shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <i className="fab fa-google text-red-500 mr-2" />
                Sign up with Google
              </button>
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
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      className="block w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-lg"
                    >
                      <option value="">Select Gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                    <div className="flex space-x-2">
                      <input
                        type="email"
                        required
                        disabled={emailVerified}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter your email"
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg disabled:bg-gray-100"
                      />
                      {!emailVerified ? (
                        <button
                          type="button"
                          disabled={!isEmailValid || emailOtpLoading}
                          onClick={sendEmailOTP}
                          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 text-sm"
                        >
                          {emailOtpLoading ? 'Sending...' : 'Verify'}
                        </button>
                      ) : (
                        <span className="px-4 py-2 bg-green-100 text-green-700 rounded-lg text-sm">Verified</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Contact Number *</label>
                    <input
                      type="tel"
                      required
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value)}
                      placeholder="Enter your contact number"
                      className="block w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Password *</label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a password"
                      className="block w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password *</label>
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm your password"
                      className="block w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              <div className="border-b border-gray-200 pb-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Address Details (Optional)</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input
                    type="text"
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    placeholder="Address Line 1"
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg md:col-span-2"
                  />
                  <input
                    type="text"
                    value={addressLine2}
                    onChange={(e) => setAddressLine2(e.target.value)}
                    placeholder="Address Line 2"
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg md:col-span-2"
                  />
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={stateVal}
                    onChange={(e) => setStateVal(e.target.value)}
                    placeholder="State"
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="Postal Code"
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="Country"
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg font-semibold hover:from-green-600 hover:to-green-700 disabled:opacity-50"
              >
                {loading ? 'Creating Account...' : 'Create Customer Account'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerSignPage;
