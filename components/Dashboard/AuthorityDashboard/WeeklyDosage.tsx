'use client';

import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { formatDate } from '@/lib/dates';

export default function WeeklyDosage({ data }: { data: { week: string; treatments: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data.map((row) => ({ ...row, week: formatDate(row.week) }))}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="week" />
        <YAxis allowDecimals={false} />
        <Tooltip labelFormatter={(week) => `Week from ${week}`} />
        <Line type="monotone" dataKey="treatments" name="Treatments" stroke="#22C55E" strokeWidth={2} />
      </LineChart>
    </ResponsiveContainer>
  );
}
