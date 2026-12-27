'use client';

import React, { useState } from 'react';
import type { AuthorityDashboardData } from '@/lib/farm';
import AntimicrobialCost from './Antimicrobialcost';
import Farms from './Farms';
import Inspections from './Inspections';
import MRLindicator from './MRLindicator';
import TreatmentWiseUsage from './TreatmentwiseUsage';
import UsageByStateMap from './UsageByStatemap';
import WeeklyDosage from './WeeklyDosage';

const TABS = [
  { id: 'farms', label: 'Farms' },
  { id: 'inspections', label: 'Inspections' },
  { id: 'usage', label: 'Medicine Usage' },
] as const;

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-green-50 p-6 sm:p-8 rounded-2xl shadow-lg border min-w-0">
      <h2 className="text-lg sm:text-xl font-bold mb-4 sm:mb-6">{title}</h2>
      {children}
    </div>
  );
}

export default function MultiDashboardTabs({ data }: { data: AuthorityDashboardData }) {
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]['id']>('farms');

  return (
    <div className="w-full mx-auto mt-6 sm:mt-8 bg-green-200 shadow-2xl rounded-2xl p-4 sm:p-6 md:p-8">
      <div className="flex flex-col sm:flex-row border-b mb-4 sm:mb-6">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 px-3 py-2 sm:px-6 sm:py-4 text-sm sm:text-base font-semibold transition-all duration-200 ${
              activeTab === tab.id
                ? 'text-green-700 border-b-4 border-green-600 bg-green-50'
                : 'text-gray-600 hover:text-gray-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'farms' && <Farms farms={data.farms} today={data.today} />}
      {activeTab === 'inspections' && <Inspections inspections={data.inspections} today={data.today} />}
      {activeTab === 'usage' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
          <ChartCard title="MRL Compliance Indicator">
            <MRLindicator percent={data.safePercent} />
          </ChartCard>
          {data.usageByReason.length === 0 ? (
            <p className="text-gray-700">No treatments were recorded in the last 6 months.</p>
          ) : (
            <>
              <ChartCard title="Treatments by State, Last 6 Months">
                <UsageByStateMap data={data.usageByState} />
              </ChartCard>
              <ChartCard title="Treatments by Reason, Last 6 Months">
                <TreatmentWiseUsage data={data.usageByReason} />
              </ChartCard>
              <ChartCard title="Treatments per Week">
                <WeeklyDosage data={data.usageByWeek} />
              </ChartCard>
              <ChartCard title="Medicine Cost per Month">
                <AntimicrobialCost data={data.usageByMonth} />
              </ChartCard>
            </>
          )}
        </div>
      )}
    </div>
  );
}
