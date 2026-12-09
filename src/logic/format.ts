/** Accepta «22,5» i «22.5». Retorna null si no és un número. */
export function parseNum(text: string): number | null {
  const t = text.trim().replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** 22.5 → «22,5»; 20 → «20». */
export function fmtNum(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  const [int, dec] = String(Math.abs(rounded)).split('.');
  const grouped = int.length > 4 ? int.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : int;
  return `${rounded < 0 ? '-' : ''}${grouped}${dec ? ',' + dec : ''}`;
}

export function fmtKg(n: number): string {
  return `${fmtNum(n)} kg`;
}

export function fmtSeconds(total: number): string {
  const s = Math.max(0, Math.round(total));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}
