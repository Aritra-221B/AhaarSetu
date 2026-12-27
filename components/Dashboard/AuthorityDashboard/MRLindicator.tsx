'use client';

import React from 'react';
import { PolarAngleAxis, RadialBarChart, RadialBar, ResponsiveContainer } from 'recharts';

export default function MRLIndicator({ percent }: { percent: number | null }) {
  if (percent === null) return <p className="text-gray-600">No animals are registered yet.</p>;
  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={300}>
        <RadialBarChart
          innerRadius="70%"
          outerRadius="90%"
          barSize={20}
          data={[{ value: percent }]}
          startAngle={180}
          endAngle={0}
        >
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          <RadialBar dataKey="value" fill="#4CAF50" background />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-4xl font-bold text-green-700">{percent}%</p>
        <p className="text-sm text-gray-600">of animals are safe today</p>
      </div>
    </div>
  );
}
