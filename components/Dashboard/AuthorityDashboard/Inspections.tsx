'use client';

import React, { useState } from 'react';
import { completeInspection } from '@/app/dashboard/actions';
import { primaryButton, secondaryButton, SelectField, TextAreaField } from '@/components/Dashboard/Shared/FormField';
import { useActionForm } from '@/components/Dashboard/Shared/useActionForm';
import { formatDate } from '@/lib/dates';
import type { AuthorityDashboardData } from '@/lib/farm';

type Inspection = AuthorityDashboardData['inspections'][number];

function OutcomeForm({ inspectionId }: { inspectionId: string }) {
  const { errors, pending, onSubmit } = useActionForm(completeInspection, 'Inspection result saved.');
  return (
    <form onSubmit={onSubmit} noValidate className="mt-4 space-y-4">
      <input type="hidden" name="inspectionId" value={inspectionId} />
      <SelectField label="Outcome" name="outcome" defaultValue="" error={errors.outcome}>
        <option value="">Select an outcome</option>
        <option value="COMPLIANT">Compliant</option>
        <option value="VIOLATION">Violation</option>
      </SelectField>
      <TextAreaField label="Findings (the farmer will see these)" name="findings" error={errors.findings} />
      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? 'Please wait…' : 'Save Result'}
      </button>
    </form>
  );
}

const STATE = {
  open: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  COMPLIANT: 'bg-green-50 text-green-700 border-green-200',
  VIOLATION: 'bg-red-50 text-red-700 border-red-200',
};

export default function Inspections({ inspections, today }: { inspections: Inspection[]; today: string }) {
  const [openId, setOpenId] = useState<string | null>(null);
  if (inspections.length === 0) {
    return <p className="text-gray-700">No inspections yet. Schedule one from the Farms tab.</p>;
  }
  return (
    <div className="space-y-4">
      {inspections.map(({ id, farmName, scheduledFor, outcome, findings }) => {
        const isDue = scheduledFor <= today;
        const label = outcome === 'COMPLIANT' ? 'Compliant' : outcome === 'VIOLATION' ? 'Violation' : isDue ? 'Result due' : 'Scheduled';
        return (
          <div key={id} className="bg-green-50 p-6 rounded-2xl shadow-lg border border-gray-200 text-left">
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-lg font-semibold text-gray-900">{farmName}</p>
              <span className={`rounded-full border px-2.5 py-1 text-xs font-medium ${STATE[outcome ?? 'open']}`}>{label}</span>
              <p className="sm:ml-auto text-sm text-gray-600">Visit: {formatDate(scheduledFor)}</p>
              {!outcome && isDue && openId !== id && (
                <button type="button" onClick={() => setOpenId(id)} className={secondaryButton}>
                  Record Result
                </button>
              )}
            </div>
            {findings && <p className="mt-2 text-sm text-gray-700 break-words">{findings}</p>}
            {!outcome && openId === id && <OutcomeForm inspectionId={id} />}
          </div>
        );
      })}
    </div>
  );
}
