function roundUpToHundreds(points: number): number {
  return Math.ceil(points / 100) * 100;
}

export function getScoreText(
  base: number,
  fu: number,
  han: number,
  limitName: string | null,
  isDealer: boolean,
  isTsumo: boolean,
): string {
  const prefix = limitName ?? `${fu}符${han}飜`;
  if (isTsumo) {
    if (isDealer) {
      return `${prefix}${roundUpToHundreds(base * 2)}点∀`;
    }
    return `${prefix}${roundUpToHundreds(base)}-${roundUpToHundreds(base * 2)}点`;
  }
  return `${prefix}${roundUpToHundreds(base * (isDealer ? 6 : 4))}点`;
}
