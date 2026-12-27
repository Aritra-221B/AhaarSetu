'use client';
import React, { useState } from 'react';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import { signIn } from 'next-auth/react';
import { z } from 'zod';
import { loginSchema } from '@/lib/validation/auth';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

interface LoginAuthFormProps {
  toggleForm: (showLogin: boolean) => void;
  showForgotPassword: (show: boolean) => void;
}

const LoginAuthForm: React.FC<LoginAuthFormProps> = ({ toggleForm, showForgotPassword }) => {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [mobileError, setMobileError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMobileError('');
    setPasswordError('');

    const parsed = loginSchema.safeParse({ phone: mobileNumber, password });
    if (!parsed.success) {
      const { fieldErrors } = z.flattenError(parsed.error);
      setMobileError(fieldErrors.phone?.[0] ?? '');
      setPasswordError(fieldErrors.password?.[0] ?? '');
      return;
    }

    setSubmitting(true);
    try {
      const result = await signIn('credentials', { ...parsed.data, redirect: false });
      if (result?.error) {
        toast.error(
          result.code === 'account_locked'
            ? 'Too many failed attempts. Try again in 15 minutes.'
            : 'Invalid mobile number or password.',
        );
        return;
      }
      toast.success('Logged in successfully.');
      router.push('/dashboard');
      router.refresh();
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-sm sm:max-w-md mx-auto p-4 sm:p-6 lg:p-8">
      <h2 className="text-3xl sm:text-4xl font-extrabold text-green-800 mb-6 sm:mb-8 text-center">Login</h2>
      <form onSubmit={handleLogin} noValidate>

      <div className="space-y-3 sm:space-y-4 mb-6 sm:mb-8">
        <div>
          <input
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="Mobile Number"
            value={mobileNumber}
            onChange={(e) => {
              setMobileNumber(e.target.value);
              setMobileError('');
            }}
            className={`w-full p-3 sm:p-4 border rounded-xl focus:outline-none focus:ring-2 focus:ring-green-600 ${mobileError ? 'border-red-500' : 'border-gray-300'}`}
          />
          {mobileError && <p className="text-red-500 text-sm mt-1">{mobileError}</p>}
        </div>
        <div className="relative">
          <input
            type={passwordVisible ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setPasswordError('');
            }}
            className={`w-full p-3 sm:p-4 border rounded-xl focus:outline-none focus:ring-2 focus:ring-green-600 pr-12 ${passwordError ? 'border-red-500' : 'border-gray-300'}`}
          />
          <button
            type="button"
            onClick={() => setPasswordVisible(!passwordVisible)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-green-600"
          >
            {passwordVisible ? <FaEyeSlash className="text-base sm:text-lg" /> : <FaEye className="text-base sm:text-lg" />}
          </button>
          {passwordError && <p className="text-red-500 text-sm mt-1">{passwordError}</p>}
        </div>
        <a onClick={() => showForgotPassword(true)} className="block text-right text-sm text-green-700 hover:underline cursor-pointer">
          Forgot password
        </a>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full disabled:opacity-60 disabled:cursor-not-allowed bg-green-600 text-white font-bold py-3 sm:py-4 rounded-xl hover:bg-green-700 transition-colors duration-300 shadow-md mb-4"
      >
        {submitting ? 'Logging in…' : 'Login'}
      </button>
      </form>
      <p className="text-center text-gray-600 text-sm">
        New to AhaarSetu? <a onClick={() => toggleForm(false)} className="text-green-700 font-semibold hover:underline transition-colors duration-200 cursor-pointer">Sign up here</a>
      </p>
    </div>
  );
};

export default LoginAuthForm;
