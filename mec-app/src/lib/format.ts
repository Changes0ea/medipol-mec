import { MecEvent } from "../data";

const MONTHS_SHORT = ["OCA", "ŞUB", "MAR", "NİS", "MAY", "HAZ", "TEM", "AĞU", "EYL", "EKİ", "KAS", "ARA"];
const TR = "tr-TR";

export const pad = (n: number) => String(n).padStart(2, "0");

export const parseDate = (value: string) => new Date(value);

export const isValidDate = (d: Date) => !Number.isNaN(d.getTime());

export const dateLong = (d: Date) =>
  new Intl.DateTimeFormat(TR, { day: "numeric", month: "long", year: "numeric" }).format(d);

export const dateShort = (d: Date) =>
  new Intl.DateTimeFormat(TR, { day: "numeric", month: "short" }).format(d);

export const timeShort = (d: Date) =>
  new Intl.DateTimeFormat(TR, { hour: "2-digit", minute: "2-digit", hour12: false }).format(d);

export const monthShort = (d: Date) => MONTHS_SHORT[d.getMonth()] ?? "---";

export type EventState = "past" | "soon" | "upcoming";

export function eventState(ev: MecEvent): EventState {
  const end = parseDate(ev.endDate || ev.date);
  if (isValidDate(end) && Date.now() > end.getTime()) return "past";
  if (ev.saveTheDate) return "soon";
  return "upcoming";
}

export const isPast = (ev: MecEvent) => eventState(ev) === "past";

export function sortedEvents(list: MecEvent[]) {
  return [...list].sort((a, b) => parseDate(a.date).getTime() - parseDate(b.date).getTime());
}

export function upcomingEvents(list: MecEvent[]) {
  return sortedEvents(list).filter((ev) => !isPast(ev));
}

export function nextEvent(list: MecEvent[]) {
  const up = upcomingEvents(list);
  return up.find((ev) => !ev.saveTheDate) ?? up[0] ?? null;
}

export function makeCode(prefix: string) {
  const stamp = Date.now().toString(36).toUpperCase().slice(-4);
  const random = Math.random().toString(36).toUpperCase().slice(2, 5);
  return `${prefix}-${stamp}${random}`;
}

export function countdown(target: Date, now = Date.now()) {
  const diff = Math.max(0, target.getTime() - now);
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    mins: Math.floor((diff % 3600000) / 60000),
    secs: Math.floor((diff % 60000) / 1000),
    done: diff === 0,
  };
}

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function isValidPhone(value: string) {
  return value.replace(/\D/g, "").length >= 10;
}

export const normalize = (value: string) => value.toLocaleLowerCase(TR).trim();
