import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import PassportCard from '@/components/Passport/PassportCard';
import { getPassport } from '@/lib/farm';
import { parsePassportCode } from '@/lib/passport-link';

type Props = { params: Promise<{ code: string }> };

const loadPassport = cache(async (rawCode: string) => {
  const code = parsePassportCode(rawCode);
  return code ? getPassport(code) : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const passport = await loadPassport((await params).code);
  return {
    title: passport ? `${passport.name} - AhaarSetu Passport` : 'Passport not found - AhaarSetu',
    robots: { index: false },
  };
}

export default async function PassportPage({ params }: Props) {
  const passport = await loadPassport((await params).code);
  if (!passport) notFound();
  return (
    <div className="min-h-screen bg-gradient-to-b from-green-900 via-green-700 to-green-300 px-4 pt-[16vh] pb-16">
      <PassportCard passport={passport} />
    </div>
  );
}
