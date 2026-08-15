'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Difficulty } from '@/lib/types';

interface SubjectInfo {
  subject: string;
  available: number;
}

export default function BlueprintForm({ subjects }: { subjects: SubjectInfo[] }) {
  const router = useRouter();
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [mix, setMix] = useState<Record<Difficulty, number>>({ EASY: 30, MEDIUM: 50, HARD: 20 });
  const [duration, setDuration] = useState(30);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const total = Object.values(counts).reduce((a, b) => a + (b || 0), 0);

  async function generate() {
    setBusy(true);
    setError('');
    const sum = mix.EASY + mix.MEDIUM + mix.HARD || 1;
    const res = await fetch('/api/blueprint/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        durationMinutes: duration,
        questionsPerSubject: counts,
        difficultyMix: {
          EASY: mix.EASY / sum,
          MEDIUM: mix.MEDIUM / sum,
          HARD: mix.HARD / sum,
        },
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? 'Generation failed.');
      setBusy(false);
      return;
    }
    router.push(`/exam/${data.examId}`);
  }

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
        1 · Questions per subject
      </h2>
      <div className="mt-3 space-y-3">
        {subjects.map((s) => (
          <div key={s.subject} className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold">{s.subject}</p>
              <p className="text-xs text-slate-400">{s.available} in bank</p>
            </div>
            <input
              type="number"
              min={0}
              max={Math.min(s.available, 200)}
              value={counts[s.subject] ?? 0}
              onChange={(e) =>
                setCounts((prev) => ({
                  ...prev,
                  [s.subject]: Math.max(0, Math.min(s.available, parseInt(e.target.value, 10) || 0)),
                }))
              }
              className="w-24 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            />
          </div>
        ))}
      </div>

      <h2 className="mt-6 text-sm font-bold uppercase tracking-wide text-slate-500">
        2 · Difficulty mix (%)
      </h2>
      <div className="mt-3 grid grid-cols-3 gap-3">
        {(['EASY', 'MEDIUM', 'HARD'] as Difficulty[]).map((diff) => (
          <div key={diff}>
            <label className="text-xs font-semibold text-slate-500">{diff}</label>
            <input
              type="number"
              min={0}
              max={100}
              value={mix[diff]}
              onChange={(e) =>
                setMix((prev) => ({
                  ...prev,
                  [diff]: Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0)),
                }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            />
          </div>
        ))}
      </div>

      <h2 className="mt-6 text-sm font-bold uppercase tracking-wide text-slate-500">
        3 · Duration (minutes)
      </h2>
      <input
        type="number"
        min={5}
        max={180}
        value={duration}
        onChange={(e) => setDuration(parseInt(e.target.value, 10) || 30)}
        className="mt-2 w-32 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
      />

      <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
        <p className="text-sm text-slate-500">
          Total: <span className="font-bold text-slate-800">{total}</span> question(s)
        </p>
        <button
          onClick={generate}
          disabled={busy || total === 0}
          className="rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy ? 'Generating…' : 'Generate Mock →'}
        </button>
      </div>

      {error && <p className="mt-3 text-sm font-medium text-red-600">{error}</p>}
    </div>
  );
}