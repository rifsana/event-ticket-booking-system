export function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function formatEventDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
