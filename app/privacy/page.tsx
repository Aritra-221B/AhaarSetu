import type { Metadata } from 'next';
import { CONTACT } from '@/constant/constant';

export const metadata: Metadata = { title: 'Privacy - AhaarSetu' };

const sections = [
  {
    title: 'What we store',
    text: 'Your name, mobile number, role and a hash of your password. For farmers, also your farm details, animals, treatments, messages to your vet and inspections. To limit repeated attempts, we briefly store IP addresses and mobile numbers used to log in or request codes.',
  },
  {
    title: 'Who can see it',
    text: 'Farmers see their own records. A vet sees the animals and phone numbers of farmers who connected them. Authority officers see each farm’s contact details, animal totals and inspections.',
  },
  {
    title: 'What is public',
    text: 'Anyone with an animal’s QR code or link can see its passport: the animal, the farm’s name and location, and each treatment with who recorded it. Phone numbers, costs and notes are not shown.',
  },
  {
    title: 'Other services',
    text: 'Verification codes are sent by SMS through Twilio, which receives your mobile number.',
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-green-900 via-green-700 to-green-300">
      <main className="max-w-4xl mx-auto px-4 pt-[16vh] pb-16">
        <h1 className="text-2xl font-semibold text-green-50 mb-6">Privacy</h1>
        <section className="space-y-6 bg-gradient-to-b from-green-100 via-green-200 to-green-200 border rounded-xl shadow-sm p-6">
          {sections.map(({ title, text }) => (
            <div key={title}>
              <h2 className="text-lg font-semibold text-gray-800">{title}</h2>
              <p className="text-[15px] leading-7 text-gray-700 mt-2">{text}</p>
            </div>
          ))}
          <div>
            <h2 className="text-lg font-semibold text-gray-800">Questions or deletion</h2>
            <p className="text-[15px] leading-7 text-gray-700 mt-2">
              Write to{' '}
              <a className="text-green-700 underline" href={`mailto:${CONTACT.email}`}>
                {CONTACT.email}
              </a>
              .
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
