'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface Props {
  user: { name: string; role: 'USER' | 'ADMIN' } | null;
}

export default function UserMenu({ user }: Props) {
  const router = useRouter();

  if (!user) {
    return (
      <Link
        href="/login"
        className="rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
      >
        Sign in
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <span className="hidden text-sm text-slate-300 sm:block">
        Hi, {user.name.split(' ')[0]}
      </span>
      <button
        onClick={async () => {
          await fetch('/api/auth/logout', { method: 'POST' });
          router.push('/');
          router.refresh();
        }}
        className="rounded-lg border border-slate-600 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
      >
        Sign out
      </button>
    </div>
  );
}