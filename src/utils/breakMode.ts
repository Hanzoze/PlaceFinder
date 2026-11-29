import { walkMinutes } from '../services/geo';
import { Place } from '../types/place';
import { minutesUntilClose } from './workingHours';

export const BREAK_OPTIONS = [15, 30, 45, 60, 90];
export const MIN_STAY_MINUTES = 10;

export function stayMinutes(p: Place, breakMinutes: number, now = new Date()): number | null {
  if (p.distanceKm == null) return null;
  const walk = walkMinutes(p.distanceKm);
  const untilClose = minutesUntilClose(p.workingHours, now);
  if (untilClose == null) return null;
  const stay = Math.min(breakMinutes - 2 * walk, untilClose - walk);
  return stay >= MIN_STAY_MINUTES ? stay : null;
}

export function returnTime(breakMinutes: number, now = new Date()): string {
  const t = new Date(now.getTime() + breakMinutes * 60000);
  return `${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}`;
}
