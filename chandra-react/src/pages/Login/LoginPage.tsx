import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authAPI, authUtils } from '../../services/authApi';

const GOOGLE_CLIENT_ID = '543977667420-095rin3j3o6kteip14l47cq8t61i4os3.apps.googleusercontent.com';

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [userType, setUserType] = useState<'customer' | 'vendor'>('customer');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showSetPasswordHint, setShowSetPasswordHint] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (!(window as any).google) {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    const msg = searchParams.get('message');
    const prefillEmail = searchParams.get('prefill_email');
    const prefillRole = searchParams.get('prefill_role');
    const googleSignup = searchParams.get('google_signup');

    if (msg) setSuccess(msg);
    if (prefillEmail) setEmail(decodeURIComponent(prefillEmail));
    if (prefillRole === 'vendor' || prefillRole === 'customer') setUserType(prefillRole);
    if (googleSignup === 'true') {
      setShowSetPasswordHint(true);
      setSuccess(
        'Google signup successful! Click "Set Password" to create a password, or use "Sign in with Google" above.'
      );
    }
  }, [searchParams]);

  const handlePostLoginRedirect = () => {
    const action = searchParams.get('action');
    const redirectPath = searchParams.get('redirect');
    window.dispatchEvent(new Event('user-logged-in'));

    if (action === 'enquiry' && redirectPath) {
      navigate(`${redirectPath}?action=enquiry`);
      return;
    }
    if (action === 'purchase' && redirectPath) {
      localStorage.removeItem('pendingPurchase');
      navigate(redirectPath);
      return;
    }
    if (redirectPath) {
      navigate(redirectPath);
      return;
    }
    navigate(userType === 'customer' ? '/profile/customer' : '/profile/vendor');
  };

  const handleGoogleLogin = () => {
    const google = (window as any).google;
    if (!google?.accounts?.oauth2) {
      setError('Google Sign-In not loaded. Please refresh the page.');
      return;
    }

    const client = google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: 'https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile',
      callback: async (response: any) => {
        if (response.error) {
          setError(`Google Sign-In failed: ${response.error}`);
          return;
        }
        setLoading(true);
        setError('');
        try {
          const userInfo = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${response.access_token}` },
          }).then((r) => r.json());

          const data = await authAPI.googleLogin({
            google_id: userInfo.sub,
            email: userInfo.email,
            email_verified: userInfo.email_verified || true,
            name: userInfo.name || '',
            full_name: userInfo.name || '',
            picture: userInfo.picture || '',
            user_type: userType,
          });

          const userData = data.user || data.data?.user || data.data;
          if (userData && userData.user_type !== userType) {
            authUtils.clearAuthData();
            setError(
              userType === 'customer'
                ? 'No customer account found. Please select "Vendor" if you have a vendor account.'
                : 'No vendor account found. Please select "Customer" if you have a customer account.'
            );
            return;
          }

          if (userType === 'vendor' && Number(userData?.is_verified) !== 1) {
            authUtils.clearAuthData();
            setError('Your vendor account is pending approval by admin.');
            return;
          }

          authUtils.storeAuthData(data);
          setSuccess('Google login successful! Redirecting...');
          setTimeout(handlePostLoginRedirect, 1200);
        } catch (err: any) {
          setError(err.message || 'Google login failed.');
        } finally {
          setLoading(false);
        }
      },
    });
    client.requestAccessToken();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      if (!email || !password) throw new Error('Please fill in all fields');
      if (!authUtils.validateEmail(email)) throw new Error('Please enter a valid email address');

      const data = await authAPI.login(email, password, userType);
      const userData = data.user || data.data?.user || data.data?.data?.user || data.data;

      if (userData && userData.user_type !== userType) {
        authUtils.clearAuthData();
        throw new Error(
          userType === 'customer'
            ? 'No customer account found with these credentials. Please select "Vendor" if you have a vendor account.'
            : 'No vendor account found with these credentials. Please select "Customer" if you have a customer account.'
        );
      }

      if (userType === 'vendor') {
        const isVerified = userData?.is_verified ?? userData?.isVerified ?? userData?.verified;
        if (Number(isVerified) !== 1) {
          authUtils.clearAuthData();
          throw new Error('Your vendor account is pending approval by the administrator.');
        }
      }

      authUtils.storeAuthData(data);
      setSuccess('Login successful! Redirecting...');
      setTimeout(handlePostLoginRedirect, 1000);
    } catch (err: any) {
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Image */}
      <div
        className="hidden lg:flex lg:flex-1 lg:items-center lg:justify-center bg-gradient-to-br from-green-500 to-green-700 p-8 relative overflow-hidden bg-cover bg-center"
        style={{
          backgroundImage:
            'url(https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1974&q=80)',
        }}
      >
        <div className="absolute inset-0 bg-black/40" />
        <div className="relative max-w-md text-center text-white z-10">
          <h1 className="text-4xl font-bold mb-4">Welcome Back!</h1>
          <p className="text-lg opacity-90">
            Sign in to access your account and continue your journey with us.
          </p>
        </div>
      </div>

      {/* Right Form */}
      <div className="flex-1 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-md">
          <div className="text-center lg:hidden mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Welcome Back</h1>
            <p className="mt-2 text-gray-600">Sign in to your account</p>
          </div>

          <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-100 space-y-6">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-3 block">Select Account Type</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setUserType('customer')}
                  className={`flex items-center justify-center p-3 border rounded-lg transition-all text-sm font-medium ${
                    userType === 'customer'
                      ? 'border-green-500 bg-green-50 text-green-700'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  Customer
                </button>
                <button
                  type="button"
                  onClick={() => setUserType('vendor')}
                  className={`flex items-center justify-center p-3 border rounded-lg transition-all text-sm font-medium ${
                    userType === 'vendor'
                      ? 'border-green-500 bg-green-50 text-green-700'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  Vendor
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full flex justify-center items-center py-3 px-4 border border-gray-300 rounded-lg shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              <i className="fab fa-google text-red-500 mr-2" />
              Sign in with Google
            </button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">Or continue with email</span>
              </div>
            </div>

            <form className="space-y-5" onSubmit={handleSubmit}>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="block w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="block w-full pl-3 pr-10 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 text-xs"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                {showSetPasswordHint && (
                  <button
                    type="button"
                    onClick={() => navigate('/Login/forgotPassword')}
                    className="text-sm font-medium text-orange-600 hover:text-orange-500"
                  >
                    Set Password /
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/Login/forgotPassword')}
                  className="text-sm font-medium text-green-600 hover:text-green-500"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-lg text-white font-medium bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 shadow-md disabled:opacity-50"
              >
                {loading ? 'Signing in...' : 'Sign in'}
              </button>

              {error && (
                <div className="rounded-lg bg-red-50 p-4 border border-red-200 text-sm text-red-800">{error}</div>
              )}
              {success && (
                <div className="rounded-lg bg-green-50 p-4 border border-green-200 text-sm text-green-800">
                  {success}
                </div>
              )}
            </form>

            <div className="text-center pt-4 border-t border-gray-200">
              <p className="text-sm text-gray-600 mb-3">Don&apos;t have an account? Choose your account type:</p>
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/Login/customersign')}
                  className="flex-1 py-2 px-4 border border-green-600 text-green-600 hover:bg-green-50 rounded-lg text-sm font-medium"
                >
                  Sign up as Customer
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/Login/vendorsign')}
                  className="flex-1 py-2 px-4 border border-green-600 text-green-600 hover:bg-green-50 rounded-lg text-sm font-medium"
                >
                  Sign up as Vendor
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
