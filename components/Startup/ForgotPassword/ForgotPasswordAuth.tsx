'use client';
import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { z } from 'zod';
import { requestOtp, resetPassword } from '@/app/startup/actions';
import { phoneSchema, resetPasswordSchema } from '@/lib/validation/auth';
import OtpCodeField from '../OtpCodeField';

interface ForgotPasswordProps {
  toggleForm: (showLogin: boolean) => void;
  showForgotPassword: (show: boolean) => void;
}

const inputClass = (error: string) =>
  `w-full p-3 sm:p-4 border rounded-xl focus:outline-none focus:ring-2 focus:ring-green-600 ${error ? 'border-red-500' : 'border-gray-300'}`;

const ForgotPassword: React.FC<ForgotPasswordProps> = ({ toggleForm, showForgotPassword }) => {
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [codeError, setCodeError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const backToLogin = () => {
    showForgotPassword(false);
    toggleForm(true);
  };

  const sendCode = async () => {
    const parsed = phoneSchema.safeParse(phone);
    if (!parsed.success) {
      setPhoneError(parsed.error.issues[0].message);
      return;
    }
    const result = await requestOtp(parsed.data);
    if (!result.ok) {
      toast.error(result.message ?? 'Could not send the code.');
      return;
    }
    setPhone(parsed.data);
    setCode('');
    setStep('code');
  };

  const saveNewPassword = async () => {
    const parsed = resetPasswordSchema.safeParse({ phone, password, code });
    if (!parsed.success) {
      const { fieldErrors } = z.flattenError(parsed.error);
      setCodeError(fieldErrors.code?.[0] ?? '');
      setPasswordError(fieldErrors.password?.[0] ?? '');
      return;
    }
    const result = await resetPassword(parsed.data);
    if (!result.ok) {
      if (result.message) toast.error(result.message);
      setCodeError(result.fieldErrors?.code ?? '');
      setPasswordError(result.fieldErrors?.password ?? '');
      if (result.fieldErrors?.phone) {
        setPhoneError(result.fieldErrors.phone);
        setStep('phone');
      }
      return;
    }
    toast.success('Password changed. Please log in.');
    backToLogin();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPhoneError('');
    setCodeError('');
    setPasswordError('');
    setSubmitting(true);
    try {
      await (step === 'phone' ? sendCode() : saveNewPassword());
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-sm sm:max-w-md mx-auto p-4 sm:p-6 lg:p-8">
      <h2 className="text-3xl sm:text-4xl font-extrabold text-green-800 mb-6 sm:mb-8 text-center">Forgot Password</h2>
      <form onSubmit={handleSubmit} noValidate>
        <div className="space-y-3 sm:space-y-4 mb-6 sm:mb-8">
          {step === 'phone' ? (
            <div>
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="Mobile Number"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setPhoneError('');
                }}
                className={inputClass(phoneError)}
              />
              {phoneError && <p className="text-red-500 text-sm mt-1">{phoneError}</p>}
            </div>
          ) : (
            <>
              <OtpCodeField
                phone={phone}
                value={code}
                error={codeError}
                onChange={(value) => {
                  setCode(value);
                  setCodeError('');
                }}
              />
              <div>
                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder="New password (min. 8 characters)"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setPasswordError('');
                  }}
                  className={inputClass(passwordError)}
                />
                {passwordError && <p className="text-red-500 text-sm mt-1">{passwordError}</p>}
              </div>
            </>
          )}
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="w-full disabled:opacity-60 disabled:cursor-not-allowed bg-green-600 text-white font-bold py-3 sm:py-4 rounded-xl hover:bg-green-700 transition-colors duration-300 shadow-md mb-4"
        >
          {submitting ? 'Please wait…' : step === 'phone' ? 'Send code' : 'Change password'}
        </button>
      </form>
      <p className="text-center text-gray-600 text-sm">
        Remember your password?{' '}
        <a
          onClick={backToLogin}
          className="text-green-700 font-semibold hover:underline transition-colors duration-200 cursor-pointer"
        >
          Login here
        </a>
      </p>
    </div>
  );
};

export default ForgotPassword;
