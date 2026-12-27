'use client';

import React, { useState } from 'react';
import { Pill } from 'lucide-react';
import { voidTreatment } from '@/app/dashboard/actions';
import { formatDate } from '@/lib/dates';
import type { TreatmentView } from '@/lib/farm';
import { primaryButton, secondaryButton, TextField } from './FormField';
import Modal from './Modal';
import { ProductSafety, StatusBadge } from './Safety';
import { useActionForm } from './useActionForm';

function VoidDialog({ treatment, onClose }: { treatment: TreatmentView; onClose: () => void }) {
  const { errors, pending, onSubmit } = useActionForm(voidTreatment, 'Treatment voided.', onClose);
  return (
    <Modal title="Void treatment" onClose={onClose}>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">Void {treatment.medicine}?</h3>
      <p className="text-sm text-gray-600 mb-4">
        Use this only for a record entered by mistake. It stays in the history, marked as void.
      </p>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <input type="hidden" name="treatmentId" value={treatment.id} />
        <TextField label="Reason" name="voidReason" error={errors.voidReason} />
        <button type="submit" disabled={pending} className={`${primaryButton} w-full`}>
          {pending ? 'Please wait…' : 'Void Treatment'}
        </button>
      </form>
    </Modal>
  );
}

export default function TreatmentHistory({
  treatments,
  showAnimal = false,
}: {
  treatments: TreatmentView[];
  showAnimal?: boolean;
}) {
  const [voiding, setVoiding] = useState<TreatmentView | null>(null);
  if (treatments.length === 0) return <p className="text-gray-600">No treatments recorded yet.</p>;

  return (
    <div className="space-y-4">
      {voiding && <VoidDialog treatment={voiding} onClose={() => setVoiding(null)} />}
      {treatments.map((treatment) => (
        <div key={treatment.id} className="bg-green-50 p-4 sm:p-6 rounded-lg shadow-sm border border-green-200 text-left">
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <Pill className="text-green-500" size={24} />
            <h3 className={`text-lg font-bold text-green-800 ${treatment.voidReason ? 'line-through' : ''}`}>
              {treatment.medicine}
              {showAnimal && ` · ${treatment.animalName} (${treatment.farmerName})`}
            </h3>
            {!treatment.voidReason && <StatusBadge status={treatment.status} />}
            <span className="sm:ml-auto text-gray-600 text-sm">Date: {formatDate(treatment.administeredOn)}</span>
          </div>
          <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm mb-3">
            {[
              ['Dosage', treatment.dosage],
              ['Reason', treatment.reason],
              ['Recorded by', treatment.recordedBy],
              ['Notes', treatment.notes ?? '-'],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-gray-600">{label}</dt>
                <dd className="font-semibold text-green-900 break-words">{value}</dd>
              </div>
            ))}
          </dl>
          {treatment.voidReason ? (
            <p className="text-sm text-gray-600">Void: {treatment.voidReason}</p>
          ) : (
            <div className="flex flex-wrap items-end justify-between gap-3">
              <ProductSafety products={treatment.products} />
              {treatment.canVoid && (
                <button type="button" onClick={() => setVoiding(treatment)} className={secondaryButton}>
                  Void
                </button>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
