/** Deterministic PRNG so a stored attempt seed always reproduces the same shuffle. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(arr: readonly T[], seed: number): T[] {
  const rng = mulberry32(seed);
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 2 ** 31);
}

/**
 * Randomly shuffles MCQ options using Fisher-Yates and calculates the new correct answer index.
 */
export function shuffleOptionsWithAnswer(
  options: string[],
  correctAnswerIndex: number | null,
): { options: string[]; correctAnswerIndex: number | null } {
  if (!options || options.length <= 1 || correctAnswerIndex === null || correctAnswerIndex < 0 || correctAnswerIndex >= options.length) {
    return { options: options ? [...options] : [], correctAnswerIndex };
  }

  const indexed = options.map((opt, idx) => ({ opt, isCorrect: idx === correctAnswerIndex }));

  // Fisher-Yates shuffle
  for (let i = indexed.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
  }

  const shuffledOptions = indexed.map((x) => x.opt);
  const newCorrectIndex = indexed.findIndex((x) => x.isCorrect);

  return {
    options: shuffledOptions,
    correctAnswerIndex: newCorrectIndex === -1 ? null : newCorrectIndex,
  };
}