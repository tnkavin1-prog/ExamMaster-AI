'use client';

import { useState, useEffect } from 'react';
import { formatClock } from '@/lib/time';

interface TimerProps {
  secondsLeft: number;
  onTimeUp?: () => void;
  onTick?: (remaining: number) => void;
  paused?: boolean;
}

export default function Timer({ secondsLeft, onTimeUp, onTick, paused = false }: TimerProps) {
  const [remaining, setRemaining] = useState(secondsLeft);

  useEffect(() => {
    if (paused || remaining <= 0) return;

    const interval = setInterval(() => {
      setRemaining((prev) => {
        const next = prev - 1;
        if (next <= 0) {
          clearInterval(interval);
          onTimeUp?.();
          return 0;
        }
        onTick?.(next);
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [paused, remaining, onTimeUp, onTick]);

  const isLow = remaining < 300;
  const isCritical = remaining < 60;

  return (
    <div
      className={`font-mono text-2xl font-bold ${
        isCritical
          ? 'text-red-600 animate-pulse'
          : isLow
          ? 'text-orange-500'
          : 'text-slate-200'
      }`}
    >
      {formatClock(remaining)}
    </div>
  );
}
