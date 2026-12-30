export const runtimeConfig = {
  backendBase: import.meta.env.VITE_BACKEND_BASE || 'http://localhost:8000/api/v1/website/',
  imgURL: import.meta.env.VITE_IMG_URL || 'https://website-uploads-lotus.s3.ap-southeast-2.amazonaws.com',
  razorpayKeyId: import.meta.env.VITE_RAZORPAY_KEY_ID || '',
  website: (import.meta.env.VITE_WEBSITE || 'lotuscasting').toLowerCase(),
  dashboardLoginUrl: import.meta.env.VITE_DASHBOARD_LOGIN_URL || 'http://localhost:5173/login',
};
