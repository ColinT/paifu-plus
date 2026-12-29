/** Picks one entry with probability proportional to `getWeight(entry)` (must be positive). */
export function pickWeightedCpuCandidate<T>(
  candidates: readonly T[],
  getWeight: (candidate: T) => number,
): T {
  if (candidates.length === 0) {
    throw new Error('pickWeightedCpuCandidate requires candidates');
  }
  let weightSum = 0;
  const weights: number[] = [];
  for (const candidate of candidates) {
    const weight = Math.max(1, getWeight(candidate));
    weights.push(weight);
    weightSum += weight;
  }
  let threshold = Math.random() * weightSum;
  for (let index = 0; index < candidates.length; index += 1) {
    const weight = weights[index]!;
    threshold -= weight;
    if (threshold <= 0) {
      const chosen = candidates[index];
      if (chosen === undefined) {
        break;
      }
      return chosen;
    }
  }
  return candidates[candidates.length - 1]!;
}
