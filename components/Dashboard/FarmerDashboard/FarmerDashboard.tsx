'use client';

import React, { useState } from 'react';
import { Users, CheckCircle, AlertTriangle, XCircle } from 'lucide-react';
import TreatmentForm from '@/components/Dashboard/Shared/TreatmentForm';
import TreatmentHistory from '@/components/Dashboard/Shared/TreatmentHistory';
import type { FarmerDashboardData } from '@/lib/farm';
import Overview from './Overview/Overview';
import AnimalsTab from './FarmAnimals/Animals';
import FarmProfileTab from './FarmProfile/FarmProfile';

export const FarmerDashboard: React.FC<{ data: FarmerDashboardData }> = ({ data }) => {
	const [activeTab, setActiveTab] = useState<'overview' | 'animals' | 'treatments' | 'profile'>('overview');
	const { animals, today } = data;
	const treatments = animals
		.flatMap((animal) => animal.treatments)
		.sort((a, b) => b.administeredOn.localeCompare(a.administeredOn));
	const stats = {
		total: animals.length,
		safe: animals.filter((a) => a.status === 'safe').length,
		warning: animals.filter((a) => a.status === 'warning').length,
		notSafe: animals.filter((a) => a.status === 'not-safe').length,
	};

	return (
		<div className="min-h-screen bg-green-50 rounded-2xl p-8">
			<div className="max-w-7xl mx-auto">
			<div className="mb-10 text-center">
				<h2 className="text-4xl font-bold text-green-800">Farmer Dashboard</h2>
				<p className="text-green-600 mt-2">Manage your livestock and track medicine compliance</p>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
				<div className="bg-green-100 rounded-xl shadow-lg border border-gray-200 p-6 flex items-center justify-between transition-transform duration-200 ease-in-out hover:scale-105">
					<div className="flex items-center">
						<div className="p-3 bg-blue-100 rounded-full"><Users className="h-7 w-7 text-blue-600" /></div>
						<div className="ml-4">
							<p className="text-md font-medium text-gray-600">Total Animals</p>
							<p className="text-3xl font-bold text-gray-900">{stats.total}</p>
						</div>
					</div>
				</div>
				<div className="bg-green-100 rounded-xl shadow-lg border border-gray-200 p-6 flex items-center justify-between transition-transform duration-200 ease-in-out hover:scale-105">
					<div className="flex items-center">
						<div className="p-3 bg-orange-100 rounded-full"><CheckCircle className="h-7 w-7 text-orange-600" /></div>
						<div className="ml-4">
							<p className="text-md font-medium text-gray-600">Safe</p>
							<p className="text-3xl font-bold text-gray-900">{stats.safe}</p>
						</div>
					</div>
				</div>
				<div className="bg-green-100 rounded-xl shadow-lg border border-gray-200 p-6 flex items-center justify-between transition-transform duration-200 ease-in-out hover:scale-105">
					<div className="flex items-center">
						<div className="p-3 bg-yellow-100 rounded-full"><AlertTriangle className="h-7 w-7 text-yellow-600" /></div>
						<div className="ml-4">
							<p className="text-md font-medium text-gray-600">Under Observation</p>
							<p className="text-3xl font-bold text-gray-900">{stats.warning}</p>
						</div>
					</div>
				</div>
				<div className="bg-green-100 rounded-xl shadow-lg border border-gray-200 p-6 flex items-center justify-between transition-transform duration-200 ease-in-out hover:scale-105">
					<div className="flex items-center">
						<div className="p-3 bg-red-100 rounded-full"><XCircle className="h-7 w-7 text-red-600" /></div>
						<div className="ml-4">
							<p className="text-md font-medium text-gray-600">Not Safe</p>
							<p className="text-3xl font-bold text-gray-900">{stats.notSafe}</p>
						</div>
					</div>
				</div>
			</div>

			<div className="bg-green-200 rounded-xl shadow-lg border border-gray-200 mb-8">
				<div className="border-b border-gray-200 px-4 sm:px-6 lg:px-8">
					<nav className="-mb-px flex flex-wrap justify-center sm:justify-start space-x-0 sm:space-x-8" aria-label="Tabs">
						{
							(
								[
									{ id: 'overview', label: 'Overview' },
									{ id: 'animals', label: 'Animals' },
									{ id: 'treatments', label: 'Treatments' },
									{ id: 'profile', label: 'Farm Profile' },
								] as const
							).map((t) => (
								<button
									key={t.id}
									onClick={() => setActiveTab(t.id)}
									className={`py-4 px-3 sm:px-4 text-base font-medium border-b-2 transition-colors duration-200 ease-in-out
									${activeTab === t.id ? 'border-green-600 text-green-700' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
								>
									{t.label}
								</button>
							))}
					</nav>
				</div>

				<div className="p-6 sm:p-8">
					{activeTab === 'overview' && <Overview data={data} treatments={treatments} />}
					{activeTab === 'animals' && <AnimalsTab animals={animals} today={today} />}
					{activeTab === 'treatments' && (
						<div className="space-y-8">
							<TreatmentForm groups={[{ label: 'Your animals', animals }]} today={today} />
							<TreatmentHistory treatments={treatments} showAnimal />
						</div>
					)}
					{activeTab === 'profile' && <FarmProfileTab profile={data.profile} />}
				</div>
			</div>
		</div>
	</div>
	);
};

export default FarmerDashboard;
