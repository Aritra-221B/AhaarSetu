import React from 'react';
import Link from 'next/link';
import { CONTACT } from '@/constant/constant';
import { FiPhone } from 'react-icons/fi';

const FooterLinks: React.FC = () => {
  return (
    <div className="flex flex-wrap justify-center items-center gap-x-6 gap-y-2 text-sm text-gray-700 md:text-base md:gap-x-8">
      <div className="flex items-center space-x-1">
        <FiPhone className="text-lg text-green-600" />
        <span className="font-semibold">Help & Support:</span>
        <span className="font-medium text-gray-700">{CONTACT.phone}</span>
      </div>
      <Link href="/privacy" className="text-gray-700 hover:text-green-600 transition-colors duration-200">Privacy</Link>
    </div>
  );
};

export default FooterLinks;
