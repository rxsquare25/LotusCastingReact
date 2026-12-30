import React, { useEffect, useState } from 'react';
import { authAPI } from '../services/authApi';

interface OTPModalProps {
  email?: string;
  phone?: string;
  otpType: 'email' | 'phone';
  onClose: () => void;
  onVerified: (data: { type: 'email' | 'phone'; email?: string; phone?: string }) => void;
}

const OTPModal: React.FC<OTPModalProps> = ({ email, phone, otpType, onClose, onVerified }) => {
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendCooldown, setResendCooldown] = useState(60);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [resendCooldown]);

  const verifyOTP = async () => {
    if (otp.length !== 6) {
      setError('Please enter a valid 6-digit OTP');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const payload: any = { otp, type: otpType };
      if (otpType === 'email') payload.email = email;
      else payload.phone = phone;
      await authAPI.verifyOTP(payload);
      onVerified({ type: otpType, email, phone });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const resendOTP = async () => {
    if (resendCooldown > 0) return;
    try {
      const payload: any = { type: otpType };
      if (otpType === 'email') payload.email = email;
      else payload.phone = phone;
      await authAPI.sendOTP(payload);
      setResendCooldown(60);
      setError('');
    } catch (err: any) {
      setError(err.message || 'Failed to resend OTP');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
        <div className="text-center mb-6">
          <h3 className="text-xl font-bold text-gray-900">
            Verify Your {otpType === 'email' ? 'Email' : 'Mobile'}
          </h3>
          <p className="text-sm text-gray-600 mt-2">
            We sent a 6-digit OTP to {otpType === 'email' ? email : phone}
          </p>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Enter OTP</label>
          <input
            type="text"
            maxLength={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
            onKeyDown={(e) => e.key === 'Enter' && verifyOTP()}
            placeholder="000000"
            className="block w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-center text-xl font-mono"
          />
        </div>

        <div className="flex justify-between items-center mb-6">
          <button
            type="button"
            disabled={resendCooldown > 0}
            onClick={resendOTP}
            className="text-sm text-green-600 hover:text-green-500 disabled:text-gray-400"
          >
            {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
          </button>
          <div className="text-sm text-gray-500">OTP expires in 10 minutes</div>
        </div>

        <div className="flex space-x-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 px-4 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={otp.length !== 6 || loading}
            onClick={verifyOTP}
            className="flex-1 py-3 px-4 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 font-medium"
          >
            {loading ? 'Verifying...' : 'Verify'}
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg bg-red-50 p-3 border border-red-200 text-sm text-red-800">
            {error}
          </div>
        )}
      </div>
    </div>
  );
};

export default OTPModal;
