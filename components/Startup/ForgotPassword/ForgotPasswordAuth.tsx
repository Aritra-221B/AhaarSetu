'use client';
import React from 'react';

interface ForgotPasswordProps {
  toggleForm: (showLogin: boolean) => void;
  showForgotPassword: (show: boolean) => void;
}

const ForgotPassword: React.FC<ForgotPasswordProps> = ({ toggleForm, showForgotPassword }) => {
  return (
    <div className="w-full max-w-sm sm:max-w-md mx-auto p-4 sm:p-6 lg:p-8">
      <h2 className="text-3xl sm:text-4xl font-extrabold text-green-800 mb-6 sm:mb-8 text-center">Forgot Password</h2>
      <p className="text-gray-700 mb-6 sm:mb-8 text-center">
        Self-service password reset with SMS verification is coming soon. Until then, please contact your
        AhaarSetu administrator to reset your password.
      </p>
      <p className="text-center text-gray-600 text-sm">
        Remember your password?{' '}
        <a
          onClick={() => {
            showForgotPassword(false);
            toggleForm(true);
          }}
          className="text-green-700 font-semibold hover:underline transition-colors duration-200 cursor-pointer"
        >
          Login here
        </a>
      </p>
    </div>
  );
};

export default ForgotPassword;
