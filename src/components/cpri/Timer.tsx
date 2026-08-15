// ============================================================================
// Timer Component — Displays countdown timer for mock test
// ============================================================================

'use client';

import { useState, useEffect, useCallback } from 'react';

interface TimerProps {
  durationSec: number;
  onTimeUp: () => void;
  onTick?: (remainingSec: number) => void;
}

export function Timer({ durationSec, onTimeUp, onTick }: TimerProps) {
  const [remaining, setRemaining] = useState(durationSec);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused || remaining <= 0) return;

    const interval = setInterval(() => {
      setRemaining((prev) => {
        const next = prev - 1;
        if (next <= 0) {
          clearInterval(interval);
          onTimeUp();
          return 0;
        }
        onTick?.(next);
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isPaused, remaining, onTimeUp, onTick]);

  const hours = Math.floor(remaining / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);
  const seconds = remaining % 60;

  const format = (n: number) => n.toString().padStart(2, '0');
  const isLow = remaining < 300; // Less than 5 minutes
  const isCritical = remaining < 60; // Less than 1 minute

  return (
    <div className="flex items-center gap-2">
      <div
        className={`font-mono text-2xl font-bold ${
          isCritical
            ? 'text-red-600 animate-pulse'
            : isLow
            ? 'text-orange-500'
            : 'text-gray-800'
        }`}
      >
        {format(hours)}:{format(minutes)}:{format(seconds)}
      </div>

      <button
        onClick={() => setIsPaused(!isPaused)}
        className="px-2 py-1 text-xs rounded border hover:bg-gray-100"
      >
        {isPaused ? '▶ Resume' : '⏸ Pause'}
      </button>
    </div>
  );
}
