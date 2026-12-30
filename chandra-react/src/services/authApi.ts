import { runtimeConfig } from '../config/runtime';

const API_BASE_URL = runtimeConfig.backendBase.replace(/\/website\/?$/, '') + '/auth';

const getAuthHeaders = (): Record<string, string> => {
  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('authToken') || localStorage.getItem('token')
      : null;
  return {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const handleResponse = async (response: Response) => {
  const text = await response.text();
  if (!text) {
    throw new Error('Empty response from server');
  }
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Invalid JSON response from server');
  }
  if (!response.ok || !data.success) {
    if (data.message && data.message.includes('pending approval')) {
      throw new Error(data.message);
    }
    throw new Error(data.message || data.error || `API request failed with status ${response.status}`);
  }
  return data;
};

const makeApiCall = async (endpoint: string, options: RequestInit = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;
  const response = await fetch(url, {
    headers: getAuthHeaders(),
    ...options,
  });
  return handleResponse(response);
};

export const authAPI = {
  async register(payload: any) {
    return makeApiCall('?action=register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async googleLogin(payload: any) {
    return makeApiCall('?action=google_login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async sendOTP(payload: any) {
    return makeApiCall('?action=send_otp', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async verifyOTP(payload: any) {
    return makeApiCall('?action=verify_otp', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async login(email: string, password: string, userType = 'customer') {
    return makeApiCall('?action=login', {
      method: 'POST',
      body: JSON.stringify({ email, password, user_type: userType }),
    });
  },
  async forgotPassword(email: string) {
    return makeApiCall('?action=forgot_password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },
  async verifyResetOTP(email: string, otp: string) {
    return makeApiCall('?action=verify_reset_otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp }),
    });
  },
  async resetPassword(email: string, resetToken: string, newPassword: string) {
    return makeApiCall('?action=reset_password', {
      method: 'POST',
      body: JSON.stringify({ email, reset_token: resetToken, new_password: newPassword }),
    });
  },
  async verifyAuth() {
    return makeApiCall('?action=verify_auth', { method: 'GET' });
  },
  async getUser() {
    return makeApiCall('?action=get_user', { method: 'GET' });
  },
  async logout() {
    try {
      return await makeApiCall('?action=logout', { method: 'POST' });
    } finally {
      authUtils.clearAuthData();
    }
  },
  async updateVendorProfile(payload: any) {
    return makeApiCall('?action=update_vendor_profile', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async checkVendorApproval(vendorId: number | string) {
    return makeApiCall('?action=check_vendor_approval', {
      method: 'POST',
      body: JSON.stringify({ vendor_id: vendorId }),
    });
  },
};

export const authUtils = {
  isAuthenticated(): boolean {
    if (typeof window === 'undefined') return false;
    const token = localStorage.getItem('authToken') || localStorage.getItem('token');
    const user = localStorage.getItem('user');
    return !!(token && user);
  },
  getCurrentUser(): any {
    try {
      if (typeof window === 'undefined') return null;
      const user = localStorage.getItem('user');
      return user ? JSON.parse(user) : null;
    } catch {
      return null;
    }
  },
  getUserType(): string | null {
    const user = this.getCurrentUser();
    return user?.user_type || (typeof window !== 'undefined' ? localStorage.getItem('userType') : null);
  },
  getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('authToken') || localStorage.getItem('token');
  },
  storeAuthData(data: any) {
    const token = data.token || data.data?.token || data.data?.data?.token || null;
    const user = data.user || data.data?.user || data.data?.data?.user || data.data || null;
    const userType = user?.user_type || user?.userType || null;
    const isVerified = user?.is_verified ?? user?.isVerified;
    if (user && isVerified !== undefined) {
      user.is_verified = isVerified;
    }
    if (typeof window !== 'undefined') {
      if (token) {
        localStorage.setItem('authToken', token);
        localStorage.setItem('token', token);
      }
      if (user) {
        localStorage.setItem('user', JSON.stringify(user));
      }
      if (userType) {
        localStorage.setItem('userType', userType);
      }
      if (isVerified !== undefined && isVerified !== null) {
        localStorage.setItem('isVerified', String(isVerified));
      }
    }
  },
  clearAuthData() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('authToken');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('userType');
      localStorage.removeItem('isVerified');
      window.dispatchEvent(new Event('user-logged-out'));
    }
  },
  isUserVerified(): boolean {
    const user = this.getCurrentUser();
    const stored = typeof window !== 'undefined' ? localStorage.getItem('isVerified') : null;
    const v = user?.is_verified ?? stored;
    if (v === undefined || v === null) return true;
    return v == 1 || v === '1' || v === true || v === 'true';
  },
  validateEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  },
  validatePassword(password: string): boolean {
    return Boolean(password && password.length >= 6);
  },
  validatePasswordMatch(password: string, confirmPassword: string): boolean {
    return password === confirmPassword;
  },
  getUserId(): number | string | null {
    const user = this.getCurrentUser();
    return user?.id || user?.user_id || user?.userId || null;
  },
};
