import Link from 'next/link';
import { primaryButton } from '@/components/Dashboard/Shared/FormField';

export default function PassportNotFound() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-green-900 via-green-700 to-green-300 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl p-8 sm:p-12 text-center max-w-lg w-full">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">Passport not found</h1>
        <p className="text-gray-600 mb-6">No animal has this passport code. Treat the product as unverified.</p>
        <Link href="/scan-qr/start" className={primaryButton}>
          Scan Again
        </Link>
      </div>
    </div>
  );
}
