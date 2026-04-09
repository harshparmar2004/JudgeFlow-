import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function confirmDoubleDelete(itemName: string): boolean {
  if (window.confirm(`Are you sure you want to delete "${itemName}"?`)) {
    if (window.confirm(`FINAL WARNING: Are you ABSOLUTELY sure you want to delete "${itemName}"? This action cannot be undone.`)) {
      return true;
    }
  }
  return false;
}
