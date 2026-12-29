/**
 * Parses the free-text measurements stored in dinosaurs.json
 * (e.g. "9.8 feet", "26,000 pounds", "10 feet (standing)", "80 mph (flying)").
 *
 * Nothing is invented: if a value cannot be parsed it is reported as
 * unavailable, and any qualifier in parentheses is kept as a note.
 */
export interface Measurement {
  raw: string;
  value: number | null;
  unit: string | null;
  note: string | null;
}

const FEET_TO_M = 0.3048;
const LB_TO_KG = 0.45359237;
const MPH_TO_KMH = 1.609344;

export function parseMeasurement(raw: string | undefined | null): Measurement {
  const text = (raw ?? '').trim();
  const match = text.match(/^([\d,]+(?:\.\d+)?)\s*([a-zA-Z]+)?\s*(?:\(([^)]+)\))?/);
  if (!match) return { raw: text, value: null, unit: null, note: null };
  const value = Number(match[1].replace(/,/g, ''));
  return {
    raw: text,
    value: Number.isFinite(value) ? value : null,
    unit: match[2]?.toLowerCase() ?? null,
    note: match[3]?.trim() ?? null,
  };
}

/** Height (or other length) in metres, or null when unavailable. */
export function toMetres(m: Measurement): number | null {
  if (m.value == null) return null;
  if (m.unit === 'feet' || m.unit === 'foot' || m.unit === 'ft') return m.value * FEET_TO_M;
  if (m.unit === 'm' || m.unit === 'metres' || m.unit === 'meters') return m.value;
  return null;
}

export function toKilograms(m: Measurement): number | null {
  if (m.value == null) return null;
  if (m.unit === 'pounds' || m.unit === 'pound' || m.unit === 'lb' || m.unit === 'lbs') return m.value * LB_TO_KG;
  if (m.unit === 'kg') return m.value;
  return null;
}

export function toKmh(m: Measurement): number | null {
  if (m.value == null) return null;
  if (m.unit === 'mph') return m.value * MPH_TO_KMH;
  if (m.unit === 'kmh' || m.unit === 'kph') return m.value;
  return null;
}

export function formatMetric(value: number | null, unit: string): string | null {
  if (value == null) return null;
  const digits = value >= 100 ? 0 : value >= 10 ? 1 : 2;
  return `${value.toLocaleString('en-US', { maximumFractionDigits: digits })} ${unit}`;
}
