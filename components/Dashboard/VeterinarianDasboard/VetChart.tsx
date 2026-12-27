'use client';

import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { addDays } from '@/lib/dates';
import type { VetDashboardData } from '@/lib/farm';

export default function VetChart({ data }: { data: VetDashboardData }) {
  const animals = data.farmers.flatMap((farmer) => farmer.animals);
  const soon = addDays(data.today, 7);
  const rows = [
    { name: 'Not Safe', value: animals.filter((animal) => animal.status === 'not-safe').length },
    { name: 'Warning', value: animals.filter((animal) => animal.status === 'warning').length },
    { name: 'Checkups Due', value: animals.filter((animal) => animal.nextCheckup && animal.nextCheckup <= soon).length },
    { name: 'Open Messages', value: data.alerts.filter((alert) => !alert.response).length },
  ];

  return (
    <div className="bg-green-50 p-6 rounded-xl shadow-lg border border-gray-200">
      <h3 className="text-xl font-bold text-green-900 mb-6">Needs Attention</h3>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={rows}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis allowDecimals={false} />
          <Tooltip />
          <Bar dataKey="value" name="Count" fill="#22C55E" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
