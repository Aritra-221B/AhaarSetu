'use client';

import React, { useState } from 'react';
import { scheduleInspection } from '@/app/dashboard/actions';
import { primaryButton, secondaryButton, TextField } from '@/components/Dashboard/Shared/FormField';
import Modal from '@/components/Dashboard/Shared/Modal';
import { useActionForm } from '@/components/Dashboard/Shared/useActionForm';
import type { AuthorityDashboardData } from '@/lib/farm';

type Farm = AuthorityDashboardData['farms'][number];
const th = 'px-4 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider';
const td = 'px-4 py-4 text-left text-gray-700';

function ScheduleDialog({ farm, today, onClose }: { farm: Farm; today: string; onClose: () => void }) {
  const { errors, pending, onSubmit } = useActionForm(scheduleInspection, 'Inspection scheduled.', onClose);
  return (
    <Modal title="Schedule inspection" onClose={onClose}>
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Inspect {farm.farmName ?? farm.name}</h3>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <input type="hidden" name="farmerId" value={farm.id} />
        <TextField label="Visit date" name="scheduledFor" type="date" min={today} error={errors.scheduledFor} />
        <button type="submit" disabled={pending} className={`${primaryButton} w-full`}>
          {pending ? 'Please wait…' : 'Schedule Inspection'}
        </button>
      </form>
    </Modal>
  );
}

export default function Farms({ farms, today }: { farms: Farm[]; today: string }) {
  const [search, setSearch] = useState('');
  const [scheduling, setScheduling] = useState<Farm | null>(null);
  const term = search.trim().toLowerCase();
  const shown = farms
    .filter((farm) =>
      [farm.name, farm.farmName, farm.farmState, farm.farmLocation, farm.phone].some((value) =>
        value?.toLowerCase().includes(term),
      ),
    )
    .sort((a, b) => b.notSafeCount - a.notSafeCount);

  return (
    <div className="space-y-6">
      {scheduling && <ScheduleDialog farm={scheduling} today={today} onClose={() => setScheduling(null)} />}
      <TextField
        label="Search farms"
        placeholder="Name, place or mobile number"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {shown.length === 0 ? (
        <p className="text-gray-700">{farms.length === 0 ? 'No farms are registered yet.' : 'No farms match.'}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-lg">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-green-400">
              <tr>
                {['Farm', 'Location', 'Animals', 'Safe', 'Not safe', 'Inspection'].map((label) => (
                  <th key={label} className={th}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-green-100 divide-y divide-green-200">
              {shown.map((farm) => (
                <tr key={farm.id}>
                  <td className={td}>
                    <p className="font-medium text-gray-900">{farm.farmName ?? farm.name}</p>
                    <p className="text-sm">
                      {farm.name}, +91 {farm.phone}
                    </p>
                  </td>
                  <td className={td}>{[farm.farmLocation, farm.farmState].filter(Boolean).join(', ') || '-'}</td>
                  <td className={td}>{farm.animalCount}</td>
                  <td className={td}>{farm.safeCount}</td>
                  <td className={`${td} ${farm.notSafeCount ? 'font-bold text-red-700' : ''}`}>{farm.notSafeCount}</td>
                  <td className={td}>
                    <button type="button" onClick={() => setScheduling(farm)} className={secondaryButton}>
                      Schedule
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
