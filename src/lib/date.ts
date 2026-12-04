import type { ISODate, Weekday } from "@/domain/types";

/** Converte uma data para "AAAA-MM-DD" no fuso local do usuário. */
export function toDateKey(d: Date | string): ISODate {
  const date = typeof d === "string" ? new Date(d) : d;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Interpreta "AAAA-MM-DD" como meio-dia local (evita saltos de fuso). */
export function fromDateKey(key: ISODate): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function addDays(key: ISODate, days: number): ISODate {
  const d = fromDateKey(key);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

export function diffDays(a: ISODate, b: ISODate): number {
  return Math.round((fromDateKey(a).getTime() - fromDateKey(b).getTime()) / 86_400_000);
}

export function weekdayOf(key: ISODate): Weekday {
  return fromDateKey(key).getDay() as Weekday;
}

/** Segunda-feira da semana da data (semanas começam na segunda). */
export function startOfWeek(key: ISODate): ISODate {
  const wd = weekdayOf(key);
  const offset = wd === 0 ? -6 : 1 - wd;
  return addDays(key, offset);
}

export function weekDays(key: ISODate): ISODate[] {
  const start = startOfWeek(key);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export const WEEKDAY_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"] as const;
export const WEEKDAY_LONG = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"] as const;
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export function formatShortDate(key: ISODate): string {
  const d = fromDateKey(key);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function formatLongDate(key: ISODate): string {
  const d = fromDateKey(key);
  return `${WEEKDAY_LONG[d.getDay()]}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`;
}

export function relativeDay(key: ISODate, today: ISODate): string {
  const diff = diffDays(key, today);
  if (diff === 0) return "Hoje";
  if (diff === 1) return "Amanhã";
  if (diff === -1) return "Ontem";
  if (diff > 1 && diff < 7) return WEEKDAY_LONG[weekdayOf(key)];
  if (diff < 0) return `há ${-diff} dias`;
  return formatShortDate(key);
}

export function formatMinutes(min: number): string {
  if (min < 60) return `${Math.round(min)} min`;
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
}

export function formatClock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(sec).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
