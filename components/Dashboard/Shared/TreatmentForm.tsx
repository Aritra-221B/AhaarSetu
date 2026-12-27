'use client';

import React, { useState } from 'react';
import { recordTreatment } from '@/app/dashboard/actions';
import { evaluateTreatment, MEDICINES, PRODUCTS_BY_SPECIES, type Product } from '@/lib/compliance';
import { isIsoDate } from '@/lib/dates';
import type { AnimalView } from '@/lib/farm';
import { REASON_LABELS, TREATMENT_REASONS } from '@/lib/validation/farm';
import { primaryButton, SelectField, TextAreaField, TextField } from './FormField';
import { ProductSafety } from './Safety';
import { useActionForm } from './useActionForm';

interface TreatmentFormProps {
  groups: { label: string; animals: AnimalView[] }[];
  today: string;
  onSaved?: () => void;
}

export default function TreatmentForm({ groups, today, onSaved }: TreatmentFormProps) {
  const animals = groups.flatMap((group) => group.animals);
  const [animalId, setAnimalId] = useState(animals.length === 1 ? animals[0].id : '');
  const [medicine, setMedicine] = useState('');
  const [administeredOn, setAdministeredOn] = useState(today);
  const [labelDays, setLabelDays] = useState<Partial<Record<Product, string>>>({});
  const { errors, pending, onSubmit } = useActionForm(recordTreatment, 'Treatment saved.', () => {
    setMedicine('');
    setLabelDays({});
    onSaved?.();
  });

  const species = animals.find((animal) => animal.id === animalId)?.species;
  const toDays = (value?: string) => (value && /^\d+$/.test(value) ? Number(value) : null);
  const preview =
    species && medicine.trim() && isIsoDate(administeredOn)
      ? evaluateTreatment(
          species,
          {
            medicine,
            administeredOn,
            labelDays: { Meat: toDays(labelDays.Meat), Milk: toDays(labelDays.Milk), Eggs: toDays(labelDays.Eggs) },
          },
          today,
        )
      : null;

  if (animals.length === 0) return <p className="text-gray-600">There are no animals to treat yet.</p>;

  return (
    <form onSubmit={onSubmit} noValidate className="bg-green-100 rounded-xl shadow-md border border-gray-200 p-6">
      <h3 className="text-xl font-bold text-green-900 mb-6">Record New Treatment</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <SelectField
          label="Animal"
          name="animalId"
          value={animalId}
          onChange={(e) => setAnimalId(e.target.value)}
          error={errors.animalId}
        >
          <option value="">Select an animal</option>
          {groups.map((group) => (
            <optgroup key={group.label} label={group.label}>
              {group.animals.map((animal) => (
                <option key={animal.id} value={animal.id}>
                  {animal.name} ({animal.species})
                </option>
              ))}
            </optgroup>
          ))}
        </SelectField>
        <TextField
          label="Medicine"
          name="medicine"
          list="medicines"
          autoComplete="off"
          placeholder="Choose from the list or type a name"
          value={medicine}
          onChange={(e) => setMedicine(e.target.value)}
          error={errors.medicine}
        />
        <datalist id="medicines">
          {MEDICINES.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        <TextField label="Dosage" name="dosage" placeholder="e.g., 10 ml" error={errors.dosage} />
        <SelectField label="Reason" name="reason" defaultValue="" error={errors.reason}>
          <option value="">Select a reason</option>
          {TREATMENT_REASONS.map((reason) => (
            <option key={reason} value={reason}>
              {REASON_LABELS[reason]}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Date given"
          name="administeredOn"
          type="date"
          max={today}
          value={administeredOn}
          onChange={(e) => setAdministeredOn(e.target.value)}
          error={errors.administeredOn}
        />
        <TextField label="Cost in ₹ (optional)" name="costRupees" inputMode="numeric" error={errors.costRupees} />
        {species &&
          PRODUCTS_BY_SPECIES[species].map((product) => {
            const name = `${product.toLowerCase()}WithdrawalDays`;
            return (
              <TextField
                key={product}
                label={`${product} withdrawal on the label, in days (optional)`}
                name={name}
                inputMode="numeric"
                value={labelDays[product] ?? ''}
                onChange={(e) => setLabelDays({ ...labelDays, [product]: e.target.value })}
                error={errors[name]}
              />
            );
          })}
        <TextAreaField label="Notes (optional)" name="notes" className="md:col-span-2" error={errors.notes} />
      </div>
      {preview && (
        <div className="mt-6 rounded-lg border border-green-200 bg-green-50 p-4">
          <p className="mb-2 text-left font-semibold text-gray-900">After this treatment</p>
          <ProductSafety products={preview} />
        </div>
      )}
      <button type="submit" disabled={pending} className={`${primaryButton} mt-6 w-full`}>
        {pending ? 'Please wait…' : 'Save Treatment'}
      </button>
    </form>
  );
}
