'use client';

import React from 'react';
import { connectVet, updateFarmProfile } from '@/app/dashboard/actions';
import { primaryButton, SelectField, TextField } from '@/components/Dashboard/Shared/FormField';
import { useActionForm } from '@/components/Dashboard/Shared/useActionForm';
import type { FarmProfile as Profile } from '@/lib/farm';
import { INDIAN_STATES } from '@/lib/validation/farm';

const card = 'bg-green-100 rounded-xl shadow-md border border-gray-200 p-6 text-left';

export default function FarmProfile({ profile }: { profile: Profile }) {
  const farm = useActionForm(updateFarmProfile, 'Farm profile saved.');
  const vet = useActionForm(connectVet, 'Vet connected.');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      <form
        // Remount after a save so the reset form shows the saved values.
        key={`${profile.farmName}|${profile.farmState}|${profile.farmLocation}`}
        onSubmit={farm.onSubmit}
        noValidate
        className={`${card} space-y-4`}
      >
        <h3 className="text-xl font-bold text-green-900">Farm Details</h3>
        <p className="text-sm text-gray-600">Buyers see these on your animals&apos; passports.</p>
        <TextField
          label="Farm name"
          name="farmName"
          defaultValue={profile.farmName ?? ''}
          error={farm.errors.farmName}
        />
        <TextField
          label="Village or town"
          name="farmLocation"
          defaultValue={profile.farmLocation ?? ''}
          error={farm.errors.farmLocation}
        />
        <SelectField
          label="State"
          name="farmState"
          defaultValue={profile.farmState ?? ''}
          error={farm.errors.farmState}
        >
          <option value="">Select a state</option>
          {INDIAN_STATES.map((state) => (
            <option key={state}>{state}</option>
          ))}
        </SelectField>
        <button type="submit" disabled={farm.pending} className={`${primaryButton} w-full`}>
          {farm.pending ? 'Please wait…' : 'Save Details'}
        </button>
      </form>

      <form onSubmit={vet.onSubmit} noValidate className={`${card} space-y-4`}>
        <h3 className="text-xl font-bold text-green-900">Your Veterinarian</h3>
        <p className="text-sm text-gray-700">
          {profile.vet
            ? `Connected to ${profile.vet.name}, +91 ${profile.vet.phone}.`
            : 'You have not connected a vet yet.'}
        </p>
        <p className="text-sm text-gray-600">
          Your vet can see your phone number and animals, record treatments and answer your messages.
          {profile.vet && ' Connecting another vet ends this access.'}
        </p>
        <TextField
          label="Vet's mobile number"
          name="phone"
          type="tel"
          inputMode="numeric"
          placeholder="10-digit mobile number"
          error={vet.errors.phone}
        />
        <button type="submit" disabled={vet.pending} className={`${primaryButton} w-full`}>
          {vet.pending ? 'Please wait…' : profile.vet ? 'Change Vet' : 'Connect Vet'}
        </button>
      </form>
    </div>
  );
}
