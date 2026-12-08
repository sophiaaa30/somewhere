import { offsetDate, today } from './data.js';

export function pastMemories(trips, date = today()) {
  return trips.filter(trip => trip.status === 'completed' && (!trip.startDate || trip.startDate <= date))
    .sort((a, b) => a.id.localeCompare(b.id));
}

export function memoryPool(trips, date = today()) {
  const past = pastMemories(trips, date);
  const dated = past.filter(trip => trip.startDate && trip.startDate.slice(0, 4) <= date.slice(0, 4));
  const priorDates = trip => Array.from({ length: trip.dayCount }, (_, index) => offsetDate(trip.startDate, index))
    .filter(day => day.slice(0, 4) < date.slice(0, 4));
  const exact = dated.flatMap(trip => {
    const match = priorDates(trip).find(day => day.slice(5) === date.slice(5));
    return match ? [{ trip, match }] : [];
  });
  if (exact.length) return { kind:'day', entries:exact };
  const month = dated.filter(trip => priorDates(trip).some(day => day.slice(5, 7) === date.slice(5, 7)));
  return { kind:month.length ? 'month' : 'random', entries:(month.length ? month : past).map(trip => ({trip})) };
}

export function dailyMemory(entries, date, rotation = 0) {
  if (!entries.length) return undefined;
  const seed = [...date].reduce((hash, char) => (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0, 0);
  return entries[(seed + rotation) % entries.length];
}
