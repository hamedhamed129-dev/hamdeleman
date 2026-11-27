import type { Gender } from './types';

export const GENDER_LABELS: Record<Gender, string> = {
  male: 'مرد',
  female: 'زن',
};

export const MIN_AGE = 18;

export function calcAge(birthYear: number): number {
  return new Date().getFullYear() - birthYear;
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('fa-IR', { dateStyle: 'short', timeStyle: 'short' });
}
