import type { BetSelection } from "@shared/schema";

export function formatOdds(odds: number): string {
  if (odds >= 0) {
    return `+${odds}`;
  }
  return odds.toString();
}

export function americanToDecimal(odds: number): number {
  if (odds > 0) {
    return (odds / 100) + 1;
  }
  return (100 / Math.abs(odds)) + 1;
}

export function calculatePayout(stake: number, odds: number): number {
  const decimal = americanToDecimal(odds);
  return stake * decimal;
}

export function calculateParlayOdds(selections: BetSelection[]): number {
  if (selections.length === 0) return 0;
  
  const totalDecimal = selections.reduce((acc, sel) => {
    return acc * americanToDecimal(sel.odds);
  }, 1);
  
  // Convert back to American odds
  if (totalDecimal >= 2) {
    return Math.round((totalDecimal - 1) * 100);
  }
  return Math.round(-100 / (totalDecimal - 1));
}

export function calculateParlayPayout(stake: number, selections: BetSelection[]): number {
  if (selections.length === 0 || stake <= 0) return 0;
  
  const totalDecimal = selections.reduce((acc, sel) => {
    return acc * americanToDecimal(sel.odds);
  }, 1);
  
  return stake * totalDecimal;
}

export function getSpreadDisplay(spread: number, isHome: boolean): string {
  const value = isHome ? spread : -spread;
  if (value > 0) {
    return `+${value}`;
  }
  return value.toString();
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatTime(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatDate(isoString: string): string {
  const date = new Date(isoString);
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  if (date.toDateString() === today.toDateString()) {
    return "Today";
  }
  if (date.toDateString() === tomorrow.toDateString()) {
    return "Tomorrow";
  }
  
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}
