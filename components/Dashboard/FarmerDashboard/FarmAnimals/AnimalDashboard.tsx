'use client';

import React, { useState } from 'react';
import { archiveAnimal, sendVetAlert } from '@/app/dashboard/actions';
import { primaryButton, secondaryButton, TextAreaField } from '@/components/Dashboard/Shared/FormField';
import Modal from '@/components/Dashboard/Shared/Modal';
import { ProductSafety, StatusBadge } from '@/components/Dashboard/Shared/Safety';
import TreatmentForm from '@/components/Dashboard/Shared/TreatmentForm';
import TreatmentHistory from '@/components/Dashboard/Shared/TreatmentHistory';
import { useActionForm } from '@/components/Dashboard/Shared/useActionForm';
import { formatDate } from '@/lib/dates';
import type { AnimalView } from '@/lib/farm';
import AnimalForm from './AnimalForm';
import QRCodeAnimal from './QRCodeAnimal/QRCodeAnimal';

function AlertDialog({ animal, onClose }: { animal: AnimalView; onClose: () => void }) {
  const { errors, pending, onSubmit } = useActionForm(sendVetAlert, 'Message sent to your vet.', onClose);
  return (
    <Modal title="Ask your vet" onClose={onClose}>
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Ask your vet about {animal.name}</h3>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <input type="hidden" name="animalId" value={animal.id} />
        <TextAreaField label="Message" name="message" placeholder="Side effects or questions" error={errors.message} />
        <button type="submit" disabled={pending} className={`${primaryButton} w-full`}>
          {pending ? 'Please wait…' : 'Send'}
        </button>
      </form>
    </Modal>
  );
}

function ArchiveDialog({ animal, onClose, onArchived }: { animal: AnimalView; onClose: () => void; onArchived: () => void }) {
  const { pending, onSubmit } = useActionForm(archiveAnimal, 'Animal removed from your list.', onArchived);
  return (
    <Modal title="Remove animal" onClose={onClose}>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">Remove {animal.name}?</h3>
      <p className="text-sm text-gray-600 mb-4">
        Use this when the animal is sold or has died. It leaves your list, and its passport and treatment history stay
        available to buyers. You cannot undo this.
      </p>
      <form onSubmit={onSubmit}>
        <input type="hidden" name="animalId" value={animal.id} />
        <button type="submit" disabled={pending} className={`${primaryButton} w-full`}>
          {pending ? 'Please wait…' : 'Remove Animal'}
        </button>
      </form>
    </Modal>
  );
}

export default function AnimalDashboard({
  animal,
  today,
  onClose,
}: {
  animal: AnimalView;
  today: string;
  onClose: () => void;
}) {
  const [dialog, setDialog] = useState<'qr' | 'alert' | 'archive' | null>(null);
  const [mode, setMode] = useState<'view' | 'edit' | 'treat'>('view');
  const closeDialog = () => setDialog(null);

  if (mode === 'edit') return <AnimalForm animal={animal} today={today} onClose={() => setMode('view')} />;

  const card = 'bg-green-100 p-6 sm:p-8 rounded-xl shadow-lg mb-6 border border-green-200 text-left';
  const heading = 'text-xl sm:text-2xl font-bold text-green-800 mb-4';

  return (
    <div className="p-4 sm:p-6 bg-green-300 rounded-2xl">
      {dialog === 'qr' && (
        <Modal title="QR passport" onClose={closeDialog}>
          <QRCodeAnimal name={animal.name} passportCode={animal.passportCode} />
        </Modal>
      )}
      {dialog === 'alert' && <AlertDialog animal={animal} onClose={closeDialog} />}
      {dialog === 'archive' && <ArchiveDialog animal={animal} onClose={closeDialog} onArchived={onClose} />}

      <div className="flex flex-col lg:flex-row justify-between items-center gap-4 mb-6 pb-4 border-b border-gray-200">
        <div className="text-center lg:text-left">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-green-800">{animal.name}</h2>
          <p className="text-base text-green-800 mt-1">Passport: {animal.passportCode}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={() => setDialog('qr')} className={secondaryButton}>View QR Code</button>
          <button type="button" onClick={() => setDialog('alert')} className={secondaryButton}>Ask Your Vet</button>
          <button type="button" onClick={() => setMode('edit')} className={secondaryButton}>Edit</button>
          <button type="button" onClick={() => setDialog('archive')} className={secondaryButton}>Remove</button>
          <button type="button" onClick={onClose} className={primaryButton}>Back to Animals</button>
        </div>
      </div>

      <div className={card}>
        <div className="flex items-center gap-3 mb-4">
          <h3 className="text-xl sm:text-2xl font-bold text-green-800">Product Safety</h3>
          <StatusBadge status={animal.status} />
        </div>
        <ProductSafety products={animal.products} />
      </div>

      <div className={card}>
        <h3 className={heading}>Basic Information</h3>
        <dl className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {[
            ['Animal type', animal.species],
            ['Breed', animal.breed ?? '-'],
            ['Age', animal.age ?? '-'],
            ['Weight', animal.weightKg ? `${animal.weightKg} kg` : '-'],
            ['Registered on', formatDate(animal.registeredOn)],
            ['Next checkup', animal.nextCheckup ? formatDate(animal.nextCheckup) : '-'],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-gray-600 text-sm">{label}</dt>
              <dd className="font-semibold text-green-900 text-base mt-1">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="text-xl sm:text-2xl font-bold text-green-800">Treatment History</h3>
          <button type="button" onClick={() => setMode(mode === 'treat' ? 'view' : 'treat')} className={secondaryButton}>
            {mode === 'treat' ? 'Cancel' : '+ Record Treatment'}
          </button>
        </div>
        {mode === 'treat' && (
          <div className="mb-6">
            <TreatmentForm
              groups={[{ label: 'Your animals', animals: [animal] }]}
              today={today}
              onSaved={() => setMode('view')}
            />
          </div>
        )}
        <TreatmentHistory treatments={animal.treatments} />
      </div>
    </div>
  );
}
