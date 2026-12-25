export function rupees(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(paise / 100);
}

/** Reads an amount typed in rupees. Returns null when it is not a valid amount. */
export function toPaise(value: string): number | null {
  const text = value.replace(/[₹,\s]/g, '');
  return /^\d+(\.\d{1,2})?$/.test(text) ? Math.round(Number(text) * 100) : null;
}

const INDIA = 'Asia/Kolkata';

export function shortDate(value: string): string {
  return new Date(value).toLocaleDateString('en-IN', {
    timeZone: INDIA,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function dateTime(value: string): string {
  return new Date(value).toLocaleString('en-IN', {
    timeZone: INDIA,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function clockTime(value: string): string {
  return new Date(value).toLocaleTimeString('en-IN', { timeZone: INDIA, hour: 'numeric', minute: '2-digit' });
}

/** 90 becomes "1 h 30 min". */
export function hoursAndMinutes(minutes: number): string {
  const total = Math.abs(Math.round(minutes));
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  // Non-breaking spaces keep the number and its unit on one line.
  const text = [hours > 0 ? `${hours}\u00a0h` : '', rest > 0 || hours === 0 ? `${rest}\u00a0min` : ''].filter(Boolean).join('\u00a0');
  return minutes < 0 ? `−${text}` : text;
}

/** 90 becomes "1 hour 30 minutes". */
export function timeInWords(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes % 60);
  return [hours > 0 ? plural(hours, 'hour') : '', rest > 0 ? plural(rest, 'minute') : ''].filter(Boolean).join(' ');
}

export function countdown(milliseconds: number): string {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const parts = [Math.floor(seconds / 60) % 60, seconds % 60].map((part) => String(part).padStart(2, '0'));
  const hours = Math.floor(seconds / 3600);
  return hours > 0 ? `${hours}:${parts.join(':')}` : parts.join(':');
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count}\u00a0${count === 1 ? one : many}`;
}

/** 754 seconds becomes "13 min", and 40 seconds stays "40 sec". */
export function videoLength(seconds: number): string {
  return seconds < 60 ? `${Math.round(seconds)}\u00a0sec` : hoursAndMinutes(Math.round(seconds / 60));
}

/** The value a date-time box needs for a moment, in the time of this device. */
export function toLocalInput(value: Date): string {
  const local = new Date(value.getTime() - value.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}
