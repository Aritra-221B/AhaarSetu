'use client';

import React, { useState } from 'react';
import { AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { primaryButton, SelectField, TextField } from '@/components/Dashboard/Shared/FormField';
import {
  describeResult,
  evaluateTreatment,
  MEDICINES,
  overallStatus,
  PRODUCTS_BY_SPECIES,
  SPECIES,
  type AnimalStatus,
  type Product,
  type ProductResult,
  type Species,
} from '@/lib/compliance';
import { isIsoDate, today } from '@/lib/dates';

const RESULTS: Record<AnimalStatus, { label: string; className: string; Icon: typeof CheckCircle }> = {
  safe: { label: 'Safe', className: 'bg-green-700', Icon: CheckCircle },
  warning: { label: 'Not Known', className: 'bg-orange-700', Icon: AlertTriangle },
  'not-safe': { label: 'Not Safe', className: 'bg-red-600', Icon: XCircle },
};

export default function MRLChecker(): React.ReactElement {
  const [medicine, setMedicine] = useState('');
  const [species, setSpecies] = useState<Species | ''>('');
  const [product, setProduct] = useState<Product | ''>('');
  const [date, setDate] = useState('');
  const [errors, setErrors] = useState<Partial<Record<'medicine' | 'species' | 'product' | 'date', string>>>({});
  const [result, setResult] = useState<ProductResult | null>(null);

  const change = (update: () => void) => {
    update();
    setResult(null);
    setErrors({});
  };

  const check = (event: React.FormEvent) => {
    event.preventDefault();
    const now = today();
    const problems: typeof errors = {};
    if (!medicine.trim()) problems.medicine = 'Medicine is required.';
    if (!species) problems.species = 'Select a species.';
    if (!product) problems.product = 'Select a product.';
    if (!isIsoDate(date)) problems.date = 'Choose a date.';
    else if (date > now) problems.date = 'The date cannot be in the future.';
    setErrors(problems);
    if (Object.keys(problems).length > 0 || !species) return;
    setResult(
      evaluateTreatment(species, { medicine: medicine.trim(), administeredOn: date }, now).find(
        (item) => item.product === product,
      ) ?? null,
    );
  };

  const shown = result && RESULTS[overallStatus([result])];

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-700 via-green-500 to-green-300 p-4 pt-[16vh] pb-16">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-4xl font-extrabold text-green-50 text-center mb-4 drop-shadow-sm">MRL Compliance Checker</h1>
        <p className="text-center text-green-50 mb-10">
          Check whether the withdrawal period after a medicine has passed, so residues stay within limits.
        </p>

        <form onSubmit={check} noValidate className="bg-white rounded-2xl shadow-xl p-8 border-b-4 border-green-500">
          <h2 className="text-2xl font-bold text-gray-800 mb-6 pb-4 border-b border-gray-200">Treatment Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <TextField
              label="Medicine"
              list="mrl-medicines"
              autoComplete="off"
              placeholder="Choose from the list or type a name"
              value={medicine}
              onChange={(e) => change(() => setMedicine(e.target.value))}
              error={errors.medicine}
            />
            <datalist id="mrl-medicines">
              {MEDICINES.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
            <TextField
              label="Last treatment date"
              type="date"
              value={date}
              onChange={(e) => change(() => setDate(e.target.value))}
              error={errors.date}
            />
            <SelectField
              label="Species"
              value={species}
              onChange={(e) =>
                change(() => {
                  setSpecies(e.target.value as Species | '');
                  setProduct('');
                })
              }
              error={errors.species}
            >
              <option value="">Select a species</option>
              {SPECIES.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </SelectField>
            <SelectField
              label="Product"
              value={product}
              disabled={!species}
              onChange={(e) => change(() => setProduct(e.target.value as Product | ''))}
              error={errors.product}
            >
              <option value="">Select a product</option>
              {species && PRODUCTS_BY_SPECIES[species].map((name) => <option key={name}>{name}</option>)}
            </SelectField>
          </div>
          <button type="submit" className={`${primaryButton} mt-8 w-full`}>
            Check Compliance
          </button>
        </form>

        {result && shown && (
          <div role="status" className={`mt-8 p-6 rounded-2xl shadow-xl flex items-center gap-4 text-white ${shown.className}`}>
            <shown.Icon size={28} className="flex-shrink-0" />
            <div>
              <h2 className="text-2xl font-bold mb-1">{shown.label}</h2>
              <p className="text-lg">{describeResult(result)}</p>
              {result.withdrawalDays !== null && <p>Withdrawal period: {result.withdrawalDays} days.</p>}
            </div>
          </div>
        )}
        <p className="mt-8 text-center text-sm text-green-950">
          This is guidance, not a residue test. If the medicine label or your vet gives a longer period, follow that.
        </p>
      </div>
    </div>
  );
}
