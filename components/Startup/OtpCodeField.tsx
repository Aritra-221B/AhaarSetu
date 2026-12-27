'use client';
import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { requestOtp } from '@/app/startup/actions';

const RESEND_SECONDS = 30;

interface OtpCodeFieldProps {
  phone: string;
  value: string;
  error: string;
  onChange: (code: string) => void;
}

const OtpCodeField: React.FC<OtpCodeFieldProps> = ({ phone, value, error, onChange }) => {
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (secondsLeft === 0) return;
    const timer = setTimeout(() => setSecondsLeft(secondsLeft - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const handleResend = async () => {
    setResending(true);
    try {
      const result = await requestOtp(phone);
      if (!result.ok) {
        toast.error(result.message ?? 'Could not send the code.');
        return;
      }
      toast.success('New code sent.');
      setSecondsLeft(RESEND_SECONDS);
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div>
      <p className="text-gray-700 mb-3 text-center">Enter the 6-digit code sent to +91 {phone}.</p>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-label="Verification code"
        placeholder="6-digit code"
        maxLength={6}
        autoFocus
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
        className={`w-full p-3 sm:p-4 border rounded-xl text-center tracking-widest focus:outline-none focus:ring-2 focus:ring-green-600 ${error ? 'border-red-500' : 'border-gray-300'}`}
      />
      {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
      <button
        type="button"
        onClick={handleResend}
        disabled={secondsLeft > 0 || resending}
        className="block ml-auto mt-2 text-sm text-green-700 enabled:hover:underline disabled:text-gray-500"
      >
        {secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : 'Resend code'}
      </button>
    </div>
  );
};

export default OtpCodeField;
