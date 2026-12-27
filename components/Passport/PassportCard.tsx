'use client';

import React, { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { primaryButton } from '@/components/Dashboard/Shared/FormField';
import { ProductSafety, StatusBadge } from '@/components/Dashboard/Shared/Safety';
import { formatDate } from '@/lib/dates';
import type { Passport } from '@/lib/farm';

const PAGE = { width: 210, height: 297, margin: 10 };

export default function PassportCard({ passport }: { passport: Passport }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);

  const downloadPdf = async () => {
    if (!cardRef.current) return;
    setSaving(true);
    // html2canvas places text by measuring an inline image; Tailwind makes images block, which shifts the text down.
    const inlineImages = document.createElement('style');
    inlineImages.textContent = 'body > div > img { display: inline !important; }';
    document.head.append(inlineImages);
    try {
      const [{ jsPDF }, { default: html2canvas }] = await Promise.all([import('jspdf'), import('html2canvas')]);
      // Drawn as an image because jsPDF's fonts have no Indian scripts.
      const canvas = await html2canvas(cardRef.current, { scale: 2, backgroundColor: '#ffffff' });
      const width = PAGE.width - 2 * PAGE.margin;
      const height = (canvas.height * width) / canvas.width;
      const pageHeight = PAGE.height - 2 * PAGE.margin;
      const pdf = new jsPDF();
      for (let offset = 0; offset < height; offset += pageHeight) {
        if (offset > 0) pdf.addPage();
        const slice = document.createElement('canvas');
        slice.width = canvas.width;
        slice.height = Math.ceil((Math.min(pageHeight, height - offset) * canvas.width) / width);
        const context = slice.getContext('2d')!;
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, slice.width, slice.height);
        context.drawImage(canvas, 0, -(offset * canvas.width) / width);
        pdf.addImage(slice.toDataURL('image/jpeg', 0.92), 'JPEG', PAGE.margin, PAGE.margin, width, (slice.height * width) / slice.width);
      }
      pdf.save(`AhaarSetu passport ${passport.passportCode}.pdf`);
    } catch {
      toast.error('Could not create the PDF. Please try again.');
    } finally {
      inlineImages.remove();
      setSaving(false);
    }
  };

  const heading = 'text-xl font-bold text-green-800 mb-4';
  return (
    <div className="max-w-3xl mx-auto">
      <div ref={cardRef} className="bg-white rounded-2xl shadow-2xl p-6 sm:p-10 space-y-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-200 pb-6">
          <div>
            <p className="text-sm text-gray-600">AhaarSetu Digital Medicine Passport</p>
            <h1 className="text-3xl sm:text-4xl leading-normal sm:leading-normal mt-2 font-extrabold text-green-800">{passport.name}</h1>
            <p className="text-sm text-gray-600 mt-1">Code: {passport.passportCode}</p>
          </div>
          <StatusBadge status={passport.status} />
        </div>

        {passport.archived && (
          <p className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-yellow-800">
            This animal has left the farm. Treatments given after that are not recorded here.
          </p>
        )}

        <section>
          <h2 className={heading}>Product Safety on {formatDate(passport.checkedOn)}</h2>
          <ProductSafety products={passport.products} />
        </section>

        <section>
          <h2 className={heading}>Animal and Farm</h2>
          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {[
              ['Animal type', passport.species],
              ['Breed', passport.breed ?? '-'],
              ['Age', passport.age ?? '-'],
              ['Farm', passport.farm],
              ['Location', passport.location ?? '-'],
              ['Registered on', formatDate(passport.registeredOn)],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-gray-600 text-sm">{label}</dt>
                <dd className="font-semibold text-green-900 break-words">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section>
          <h2 className={heading}>Treatment History</h2>
          {passport.treatments.length === 0 && <p className="text-gray-600">No treatments on record.</p>}
          <ul className="divide-y divide-gray-200">
            {passport.treatments.map((treatment) => (
              <li key={treatment.id} className="py-4 first:pt-0">
                <p className="font-semibold text-gray-900">
                  {treatment.medicine}
                  {treatment.voided && <span className="font-normal text-gray-600"> (void: entered by mistake)</span>}
                </p>
                <p className="text-sm text-gray-600 mb-2">
                  {formatDate(treatment.administeredOn)} · {treatment.recordedBy}
                </p>
                {!treatment.voided && <ProductSafety products={treatment.products} />}
              </li>
            ))}
          </ul>
        </section>

        <p className="text-xs text-gray-600">
          Based on treatments recorded by the farmer and vet, not on a laboratory test. The medicine label and your vet
          have the final word.
        </p>
      </div>
      <div className="mt-6 text-center">
        <button type="button" onClick={downloadPdf} disabled={saving} className={primaryButton}>
          {saving ? 'Please wait…' : 'Download PDF'}
        </button>
      </div>
    </div>
  );
}
