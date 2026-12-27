'use client';

import React from 'react';
import Link from 'next/link';
import QRCode from 'react-qr-code';
import { secondaryButton } from '@/components/Dashboard/Shared/FormField';
import { passportPath } from '@/lib/passport-link';

export default function QRCodeAnimal({ name, passportCode }: { name: string; passportCode: string }) {
  const path = passportPath(passportCode);
  const url = `${process.env.NEXT_PUBLIC_APP_URL || window.location.origin}${path}`;

  return (
    <div className="flex flex-col items-center justify-center p-4 bg-white">
      <h3 className="text-lg font-semibold mb-2">Digital passport: {name}</h3>
      <div className="p-2 bg-white border border-gray-200 rounded-md">
        <QRCode value={url} size={192} />
      </div>
      <p className="mt-2 text-sm text-gray-500">Code: {passportCode}</p>
      <p className="mt-2 mb-4 text-sm text-gray-600">Scan to verify product safety</p>
      <Link href={path} target="_blank" className={secondaryButton}>
        Open Passport
      </Link>
    </div>
  );
}
