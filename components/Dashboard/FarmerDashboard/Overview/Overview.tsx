'use client';

import React from 'react';
import { describeResult } from '@/lib/compliance';
import { addDays, formatDate } from '@/lib/dates';
import type { FarmerDashboardData, TreatmentView } from '@/lib/farm';

interface Item {
  id: string;
  tone: 'green' | 'yellow' | 'red';
  title: string;
  detail: string;
}

const DOTS: Record<Item['tone'], string> = { green: 'bg-green-500', yellow: 'bg-yellow-500', red: 'bg-red-500' };

function ItemList({ title, items, empty }: { title: string; items: Item[]; empty: string }) {
  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-4">{title}</h2>
      <ul className="rounded-xl border border-gray-200 overflow-hidden shadow-sm animate-fade-in">
        {items.length === 0 && <li className="px-6 py-4 bg-green-100 text-gray-600">{empty}</li>}
        {items.map((item) => (
          <li
            key={item.id}
            className="px-6 py-4 bg-green-100 border-b border-gray-100 last:border-b-0 flex items-center justify-between gap-4"
          >
            <div className="flex text-left flex-col">
              <p className="text-base font-medium text-gray-800">{item.title}</p>
              <p className="text-sm text-gray-600 break-words">{item.detail}</p>
            </div>
            <span className={`flex-shrink-0 inline-flex h-3 w-3 rounded-full ${DOTS[item.tone]}`} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Overview({ data, treatments }: { data: FarmerDashboardData; treatments: TreatmentView[] }) {
  const { animals, alerts, inspections, today } = data;
  const soon = addDays(today, 7);

  const reminders: Item[] = [
    ...animals.flatMap((animal) =>
      animal.products
        .filter((result) => result.status !== 'safe')
        .map((result) => ({
          id: `${animal.id}-${result.product}`,
          tone: result.status === 'unknown' ? ('yellow' as const) : ('red' as const),
          title: `${animal.name}: ${result.product.toLowerCase()}`,
          detail: describeResult(result),
        })),
    ),
    ...animals
      .filter((animal) => animal.nextCheckup && animal.nextCheckup <= soon)
      .map((animal) => ({
        id: `${animal.id}-checkup`,
        tone: 'yellow' as const,
        title: `${animal.name}: checkup`,
        detail: `${animal.nextCheckup! < today ? 'Overdue since' : 'Due on'} ${formatDate(animal.nextCheckup!)}`,
      })),
    ...inspections
      .filter((inspection) => !inspection.outcome)
      .map((inspection) => ({
        id: inspection.id,
        tone: 'yellow' as const,
        title: 'Farm inspection',
        detail: `Scheduled for ${formatDate(inspection.scheduledFor)}`,
      })),
  ];

  const recent: Item[] = treatments
    .filter((treatment) => !treatment.voidReason)
    .slice(0, 5)
    .map((treatment) => ({
      id: treatment.id,
      tone: treatment.status === 'safe' ? 'green' : treatment.status === 'warning' ? 'yellow' : 'red',
      title: `${treatment.medicine} given to ${treatment.animalName}`,
      detail: `${formatDate(treatment.administeredOn)} · ${treatment.recordedBy}`,
    }));

  const messages: Item[] = alerts.map((alert) => ({
    id: alert.id,
    tone: alert.response ? 'green' : 'yellow',
    title: `${alert.animalName}: ${alert.message}`,
    detail: alert.response ? `Vet: ${alert.response}` : 'Waiting for your vet to reply',
  }));

  const visits: Item[] = inspections
    .filter((inspection) => inspection.outcome)
    .map((inspection) => ({
      id: inspection.id,
      tone: inspection.outcome === 'COMPLIANT' ? 'green' : 'red',
      title: `Inspection on ${formatDate(inspection.scheduledFor)}: ${
        inspection.outcome === 'COMPLIANT' ? 'compliant' : 'violation'
      }`,
      detail: inspection.findings ?? '',
    }));

  return (
    <div className="space-y-8">
      <ItemList title="Reminders" items={reminders} empty="Nothing needs your attention." />
      <ItemList title="Recent Activity" items={recent} empty="No treatments recorded yet." />
      {messages.length > 0 && <ItemList title="Messages to Your Vet" items={messages} empty="" />}
      {visits.length > 0 && <ItemList title="Inspection Results" items={visits} empty="" />}
    </div>
  );
}
