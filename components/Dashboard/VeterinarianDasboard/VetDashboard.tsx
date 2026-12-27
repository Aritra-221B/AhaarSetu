'use client';

import React, { useState } from 'react';
import { ProductSafety, StatusBadge } from '@/components/Dashboard/Shared/Safety';
import TreatmentForm from '@/components/Dashboard/Shared/TreatmentForm';
import TreatmentHistory from '@/components/Dashboard/Shared/TreatmentHistory';
import type { VetDashboardData } from '@/lib/farm';
import VetAlerts from './VetAlerts';
import VetChart from './VetChart';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'farms', label: 'Farmers & Animals' },
  { id: 'treatments', label: 'Treatments' },
] as const;

export const VetDashboard: React.FC<{ data: VetDashboardData }> = ({ data }) => {
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]['id']>('overview');
  const { farmers, alerts, today } = data;
  const treatments = farmers
    .flatMap((farmer) => farmer.animals)
    .flatMap((animal) => animal.treatments)
    .sort((a, b) => b.administeredOn.localeCompare(a.administeredOn));

  return (
    <div className="min-h-screen rounded-2xl bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Dashboard Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-extrabold text-green-900 mb-2">
            Veterinarian Dashboard
          </h1>
          <p className="text-lg text-green-600">
            Monitor and manage livestock health across multiple farms
          </p>
          
        </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="border-b border-gray-200 px-4 sm:px-6">
            <nav className="-mb-px flex gap-6" aria-label="Tabs">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`py-4 text-sm font-medium border-b-2 transition-colors ${activeTab === t.id ? 'border-green-600 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                >
                  {t.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="p-6">
            {activeTab === 'overview' && (
              <div className="space-y-8">
                <VetChart data={data} />
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">Messages from Farmers</h2>
                  <VetAlerts alerts={alerts} />
                </div>
              </div>
            )}

            {activeTab === 'farms' && (
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-4">Assigned Farmers and Animals</h2>
                {farmers.length === 0 && (
                  <p className="text-gray-600">
                    No farmers yet. A farmer connects to you by entering your mobile number in their Farm Profile tab.
                  </p>
                )}
                <div className="space-y-6">
                  {farmers.map((farmer) => (
                    <div key={farmer.id} className="border border-gray-200 rounded-lg p-4 bg-green-50 shadow-sm text-left">
                      <p className="font-semibold text-gray-900">
                        {farmer.name}
                        {farmer.farmName && `, ${farmer.farmName}`}
                      </p>
                      <p className="text-sm text-gray-600">+91 {farmer.phone}</p>
                      {farmer.animals.length === 0 && <p className="text-sm text-gray-600 mt-2">No animals registered.</p>}
                      <ul className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {farmer.animals.map((animal) => (
                          <li key={animal.id} className="rounded-lg border border-gray-200 bg-white p-4">
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <p className="font-medium text-gray-900">
                                {animal.name} <span className="text-sm text-gray-600">({animal.species})</span>
                              </p>
                              <StatusBadge status={animal.status} />
                            </div>
                            <ProductSafety products={animal.products} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'treatments' && (
              <div className="space-y-8">
                <TreatmentForm
                  groups={farmers.map((farmer) => ({ label: farmer.name, animals: farmer.animals }))}
                  today={today}
                />
                <TreatmentHistory treatments={treatments} showAnimal />
              </div>
            )}
          </div>
        </div>
      </div>
  );
};

export default VetDashboard;
