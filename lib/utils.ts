import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Show a stored HH:mm slot time as 4:00 PM. The API value stays 24-hour. */
export function formatSlotTime(time: string): string {
  const match = /^(\d{1,2}):(\d{2})/.exec(time.trim());
  if (!match) return time;
  const hours = Number(match[1]);
  const minutes = match[2];
  if (Number.isNaN(hours) || hours < 0 || hours > 23) return time;
  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes} ${period}`;
}

/** First real photo on a turf, including Cloudinary. Dummy example.com links are skipped. */
export function turfPhoto(images: string[] | undefined, fallback: string): string {
  const photo = images?.find((src) => src.startsWith('https://') && !src.includes('example.com'));
  return photo || fallback;
}

export function formatSlotRange(start: string, end: string): string {
  return `${formatSlotTime(start)} – ${formatSlotTime(end)}`;
}
