'use client';

import React from 'react';
import { createAnimal, updateAnimal } from '@/app/dashboard/actions';
import { primaryButton, secondaryButton, SelectField, TextField } from '@/components/Dashboard/Shared/FormField';
import { useActionForm } from '@/components/Dashboard/Shared/useActionForm';
import { SPECIES } from '@/lib/compliance';
import type { AnimalView } from '@/lib/farm';

/** Adds an animal, or edits one when `animal` is given. Species and birth date can't change afterwards. */
export default function AnimalForm({
  animal,
  today,
  onClose,
}: {
  animal?: AnimalView;
  today: string;
  onClose: () => void;
}) {
  const { errors, pending, onSubmit } = useActionForm(
    animal ? updateAnimal : createAnimal,
    animal ? 'Animal updated.' : 'Animal added.',
    onClose,
  );

  return (
    <div className="rounded-xl overflow-hidden border border-gray-200 bg-white shadow-lg sm:max-w-4xl sm:mx-auto">
      <div className="bg-green-700 px-6 py-4 flex items-center justify-between">
        <h2 className="text-lg font-bold text-green-50">{animal ? `Edit ${animal.name}` : 'Add Animal'}</h2>
        <button type="button" onClick={onClose} className={secondaryButton}>
          Cancel
        </button>
      </div>
      <form onSubmit={onSubmit} noValidate className="bg-green-100 p-6">
        {animal && <input type="hidden" name="animalId" value={animal.id} />}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <TextField
            label="Name or tag number"
            name="name"
            placeholder="e.g., Lakshmi"
            defaultValue={animal?.name}
            error={errors.name}
          />
          {!animal && (
            <SelectField label="Species" name="species" defaultValue="" error={errors.species}>
              <option value="">Select a species</option>
              {SPECIES.map((species) => (
                <option key={species}>{species}</option>
              ))}
            </SelectField>
          )}
          <TextField
            label="Breed (optional)"
            name="breed"
            placeholder="e.g., Gir"
            defaultValue={animal?.breed ?? ''}
            error={errors.breed}
          />
          {!animal && (
            <TextField
              label="Date of birth (optional)"
              name="dateOfBirth"
              type="date"
              max={today}
              error={errors.dateOfBirth}
            />
          )}
          <TextField
            label="Weight in kg (optional)"
            name="weightKg"
            inputMode="decimal"
            defaultValue={animal?.weightKg ?? ''}
            error={errors.weightKg}
          />
          <TextField
            label="Next checkup (optional)"
            name="nextCheckup"
            type="date"
            defaultValue={animal?.nextCheckup ?? ''}
            error={errors.nextCheckup}
          />
        </div>
        <button type="submit" disabled={pending} className={`${primaryButton} mt-6 w-full`}>
          {pending ? 'Please wait…' : animal ? 'Save Changes' : 'Add Animal'}
        </button>
      </form>
    </div>
  );
}
