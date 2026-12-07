import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString('en-LK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function formatPhoneNumber(phone: string): string {
  const trimmed = phone.trim()
  const digits = trimmed.replace(/\D/g, '')

  // Keep short local emergency/crisis codes like 1191, 2477, 119, 1990, 110, 116 readable
  if (digits.length > 0 && digits.length <= 5) {
    return digits
  }

  // Format Sri Lankan +94 numbers (e.g., 94771234567 -> +94 77 123 4567)
  if (digits.startsWith('94') && digits.length === 11) {
    return `+94 ${digits.slice(2, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`
  }

  // Format local 10-digit Sri Lankan numbers (e.g., 0771234567 -> 077 123 4567)
  if (digits.startsWith('0') && digits.length === 10) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`
  }

  // Format general international numbers (>= 10 digits)
  if (digits.length >= 10) {
    return `+${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`
  }

  return trimmed
}

export function speakingRate(text: string): number {
  const words = text.trim().split(/\s+/).filter((w) => w.length > 0)
  return (words.length / 150) * 60
}

export async function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * SSR-safe HTML escaping for both Node.js server routes and browser contexts.
 */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
