'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function RetryWrongButton({ attemptId }: { attemptId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function retry() {
    setBusy(true);
    setError('');
    const res = await fetch(`/api/attempts/${attemptId}/retry`, { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? 'Could not create retry test.');
      setBusy(false);
      return;
    }
    router.push(`/exam/${data.examId}`);
  }

  return (
    <div>
      <button
        onClick={retry}
        disabled={busy}
        className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
      >
        {busy ? 'Preparing…' : 'Retry Wrong Questions →'}
      </button>
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}