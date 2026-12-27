import React from 'react';
import { describeResult, type AnimalStatus, type ProductResult } from '@/lib/compliance';

const BADGES: Record<AnimalStatus, { label: string; className: string }> = {
  safe: { label: 'Safe', className: 'bg-green-50 text-green-700 border-green-200' },
  warning: { label: 'Warning', className: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
  'not-safe': { label: 'Not Safe', className: 'bg-red-50 text-red-700 border-red-200' },
};

export function StatusBadge({ status }: { status: AnimalStatus }) {
  const { label, className } = BADGES[status];
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${className}`}>
      {label}
    </span>
  );
}

const DOTS: Record<ProductResult['status'], string> = {
  safe: 'bg-green-500',
  unknown: 'bg-yellow-500',
  withdrawal: 'bg-red-500',
  banned: 'bg-red-500',
};

export function ProductSafety({ products }: { products: ProductResult[] }) {
  return (
    <ul className="space-y-2 text-sm text-left">
      {products.map((result) => (
        <li key={result.product} className="flex items-start gap-2 text-gray-700">
          <span className={`mt-1.5 h-2.5 w-2.5 flex-shrink-0 rounded-full ${DOTS[result.status]}`} />
          <span>
            <span className="font-semibold text-gray-900">{result.product}:</span> {describeResult(result)}
          </span>
        </li>
      ))}
    </ul>
  );
}
