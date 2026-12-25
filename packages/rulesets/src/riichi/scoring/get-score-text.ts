function roundUpToHundreds(points: number): number {
  return Math.ceil(points / 100) * 100;
}

function formatPoints(points: number): string {
  return roundUpToHundreds(points).toLocaleString('en-US');
}

export function getScoreText(
  base: number,
  fu: number,
  han: number,
  limitName: string | null,
  isDealer: boolean,
  isTsumo: boolean,
): string {
  const prefix = limitName ?? `${han} han ${fu} fu`;
  if (isTsumo) {
    if (isDealer) {
      return `${prefix} · ${formatPoints(base * 2)} from each`;
    }
    const nonDealerPayment = formatPoints(base);
    const dealerPayment = formatPoints(base * 2);
    return `${prefix} · ${nonDealerPayment} / ${dealerPayment}`;
  }
  return `${prefix} · ${formatPoints(base * (isDealer ? 6 : 4))}`;
}
