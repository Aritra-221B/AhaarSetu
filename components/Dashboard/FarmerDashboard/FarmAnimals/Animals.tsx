'use client';

import React, { useState } from 'react';
import QRCode from 'react-qr-code';
import Modal from '@/components/Dashboard/Shared/Modal';
import { StatusBadge } from '@/components/Dashboard/Shared/Safety';
import { formatDate } from '@/lib/dates';
import type { AnimalView } from '@/lib/farm';
import { passportPath } from '@/lib/passport-link';
import AnimalDashboard from './AnimalDashboard';
import AnimalForm from './AnimalForm';
import QRCodeAnimal from './QRCodeAnimal/QRCodeAnimal';
import SearchAnimal from './SearchAnimal';

export default function Animals({ animals, today }: { animals: AnimalView[]; today: string }): React.ReactElement {
  const [showAdd, setShowAdd] = useState(false);
  const [selectedAnimalId, setSelectedAnimalId] = useState<string | null>(null);
  const [qrAnimal, setQrAnimal] = useState<AnimalView | null>(null);
  const [filteredAnimals, setFilteredAnimals] = useState<AnimalView[]>(animals);

  if (showAdd) return <AnimalForm today={today} onClose={() => setShowAdd(false)} />;

  const selected = animals.find((animal) => animal.id === selectedAnimalId);
  if (selected) return <AnimalDashboard animal={selected} today={today} onClose={() => setSelectedAnimalId(null)} />;

  return (
    <div className="rounded-xl border border-gray-200 bg-green-300 overflow-hidden shadow-lg">
      {qrAnimal && (
        <Modal title="QR passport" onClose={() => setQrAnimal(null)}>
          <QRCodeAnimal name={qrAnimal.name} passportCode={qrAnimal.passportCode} />
        </Modal>
      )}
      <div className="flex items-center justify-between bg-green-700 px-6 py-4">
        <p className="text-lg font-bold text-green-50">Your Animals</p>
        <button onClick={() => setShowAdd(true)} className="inline-flex items-center rounded-lg bg-green-100 px-3 py-1.5 text-sm font-bold text-green-700 shadow-sm hover:bg-green-400 hover:text-green-50 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-colors">
          + Add Animal
        </button>
      </div>

      <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
        <SearchAnimal animals={animals} setFilteredAnimals={setFilteredAnimals} />
        {filteredAnimals.length === 0 && (
          <p className="text-green-900">
            {animals.length === 0 ? 'You have no animals yet. Add your first one to create its passport.' : 'No animals match.'}
          </p>
        )}
        {filteredAnimals.map((a) => (
          <div key={a.id} className="bg-green-100 border border-gray-200 rounded-xl p-4 sm:p-6 shadow-md transition-all duration-200 ease-in-out hover:shadow-lg hover:scale-[1.01]">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-full bg-green-700 border border-green-200 flex items-center justify-center text-green-100 text-base font-semibold">{a.species.slice(0, 1)}</div>
                <div className="text-left">
                  <p className="text-lg md:text-xl font-bold text-gray-900">{a.name}</p>
                  <p className="text-sm text-gray-500">{a.species}{a.breed && ` · ${a.breed}`}</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <StatusBadge status={a.status} />
                <button
                  type="button"
                  onClick={() => setQrAnimal(a)}
                  aria-label={`QR code for ${a.name}`}
                  className="ml-2 sm:ml-4 bg-white p-1 rounded"
                >
                  <QRCode value={passportPath(a.passportCode)} size={40} />
                </button>
                <button
                  onClick={() => {
                    setSelectedAnimalId(a.id);
                  }}
                  className="rounded-lg border border-green-300 text-green-700 bg-green-50 hover:bg-green-200 text-xs sm:text-sm px-3 py-1.5 transition-colors"
                >
                  View Profile
                </button>
              </div>
            </div>

            <div className="mt-4 sm:mt-6 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs sm:text-sm">
              <div className="flex flex-col">
                <p className="text-gray-500">Age</p>
                <p className="font-semibold text-gray-900">{a.age ?? '-'}</p>
              </div>
              <div className="flex flex-col">
                <p className="text-gray-500">Weight</p>
                <p className="font-semibold text-gray-900">{a.weightKg ? `${a.weightKg} kg` : '-'}</p>
              </div>
              <div className="flex flex-col">
                <p className="text-gray-500">Last treatment</p>
                <p className="font-semibold text-gray-900">{a.treatments[0] ? formatDate(a.treatments[0].administeredOn) : '-'}</p>
              </div>
              <div className="flex flex-col">
                <p className="text-gray-500">Next checkup</p>
                <p className="font-semibold text-gray-900">{a.nextCheckup ? formatDate(a.nextCheckup) : '-'}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
