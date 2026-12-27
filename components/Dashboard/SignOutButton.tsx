import { signOut } from '@/auth';

export function SignOutButton() {
  return (
    <form
      action={async () => {
        'use server';
        await signOut({ redirectTo: '/startup' });
      }}
    >
      <button
        type="submit"
        className="px-4 py-2 rounded-lg bg-white/90 text-green-800 font-semibold hover:bg-white transition-colors duration-200 shadow"
      >
        Log out
      </button>
    </form>
  );
}
