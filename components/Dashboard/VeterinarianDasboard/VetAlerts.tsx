'use client';

import React, { useState } from 'react';
import { AlertCircle, CheckCircle, MessageSquare } from 'lucide-react';
import { respondToAlert } from '@/app/dashboard/actions';
import { primaryButton, TextAreaField } from '@/components/Dashboard/Shared/FormField';
import { useActionForm } from '@/components/Dashboard/Shared/useActionForm';
import { formatDate } from '@/lib/dates';
import type { AlertView } from '@/lib/farm';

function ResponseForm({ alertId }: { alertId: string }) {
  const { errors, pending, onSubmit } = useActionForm(respondToAlert, 'Reply sent.');
  return (
    <form onSubmit={onSubmit} noValidate className="mt-4 space-y-3">
      <input type="hidden" name="alertId" value={alertId} />
      <TextAreaField label="Reply" name="response" error={errors.response} />
      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? 'Please wait…' : 'Send Reply'}
      </button>
    </form>
  );
}

export default function VetAlerts({ alerts }: { alerts: AlertView[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  if (alerts.length === 0) return <p className="text-gray-600">No messages from farmers yet.</p>;

  return (
    <div className="space-y-4">
      {alerts.map((alert) => (
        <div key={alert.id} className="bg-white rounded-xl shadow-lg border border-gray-200 p-6 text-left">
          <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              {alert.response ? (
                <CheckCircle size={24} className="text-green-500 mt-1 flex-shrink-0" />
              ) : (
                <AlertCircle size={24} className="text-red-500 mt-1 flex-shrink-0" />
              )}
              <div>
                <p className="font-semibold text-lg text-gray-900 mb-1">
                  {alert.farmerName} about {alert.animalName}
                </p>
                <p className="text-sm text-gray-700 leading-relaxed break-words">{alert.message}</p>
                <p className="text-xs text-gray-600 mt-1">
                  {formatDate(alert.createdOn)} · +91 {alert.farmerPhone}
                </p>
                {alert.response && <p className="text-sm text-green-700 mt-2">You replied: {alert.response}</p>}
              </div>
            </div>
            {!alert.response && openId !== alert.id && (
              <button type="button" onClick={() => setOpenId(alert.id)} className={`${primaryButton} gap-2`}>
                <MessageSquare size={18} />
                Respond
              </button>
            )}
          </div>
          {!alert.response && openId === alert.id && <ResponseForm alertId={alert.id} />}
        </div>
      ))}
    </div>
  );
}
