'use client';

import React from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export default function AntimicrobialCost({ data }: { data: { month: string; cost: number; treatments: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <ComposedChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="month" />
        <YAxis yAxisId="cost" />
        <YAxis yAxisId="treatments" orientation="right" allowDecimals={false} />
        <Tooltip />
        <Legend />
        <Bar yAxisId="cost" dataKey="cost" barSize={30} fill="#22C55E" name="Cost (₹)" />
        <Line yAxisId="treatments" type="monotone" dataKey="treatments" stroke="#ff7300" name="Treatments" />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
