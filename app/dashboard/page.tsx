import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { getAuthorityDashboard, getFarmerDashboard, getVetDashboard } from '@/lib/farm';
import { ROLE_LABELS } from '@/lib/roles';
import { FarmerDashboard } from '@/components/Dashboard/FarmerDashboard/FarmerDashboard';
import { VetDashboard } from '@/components/Dashboard/VeterinarianDasboard/VetDashboard';
import { AuthorityDashboard } from '@/components/Dashboard/AuthorityDashboard/AuthorityDashboard';
import { SignOutButton } from '@/components/Dashboard/SignOutButton';

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect('/startup');

  const { id, name, role } = session.user;

  return (
    <div className="bg-gradient-to-b from-green-900 via-green-700 to-green-300">
      <div className="w-full py-8 px-6 lg:px-8 text-center">
        <h1 className="text-5xl font-extrabold text-white mb-2 mt-20 drop-shadow-lg">Welcome {name}!</h1>
        <p className="text-white text-lg mb-6">Signed in as {ROLE_LABELS[role]}</p>
        <div className="flex justify-center">
          <SignOutButton />
        </div>
        <div className="mt-8">
          {role === 'FARMER' && <FarmerDashboard data={await getFarmerDashboard(id)} />}
          {role === 'VETERINARIAN' && <VetDashboard data={await getVetDashboard(id)} />}
          {role === 'AUTHORITY' && <AuthorityDashboard data={await getAuthorityDashboard()} />}
        </div>
      </div>
    </div>
  );
}
