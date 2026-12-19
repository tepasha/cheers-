/** Перетворення текстового значення форми на Date для пікера з резервним значенням і межами дат. */

import { formatDateInput, parseDateInput, parseTimeInput } from './dateInput';

/** Відкидає час у локальному часовому поясі для порівняння календарних дат. */
export const calendarDay = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** Для часу зберігає дату fallback; для дати розбирає текст і затискає результат між календарними межами. */
export function pickerValue(
  value: string,
  mode: 'date' | 'time',
  fallback: Date,
  minimumDate?: Date,
  maximumDate?: Date,
): Date {
  if (mode === 'time') {
    const time = parseTimeInput(value);
    const date = new Date(fallback);
    if (time) date.setHours(time.hours, time.minutes, 0, 0);
    return date;
  }
  const parsed = parseDateInput(value);
  let date = parsed ? new Date(parsed.year, parsed.month - 1, parsed.day) : calendarDay(fallback);
  if (minimumDate && date < calendarDay(minimumDate)) date = calendarDay(minimumDate);
  if (maximumDate && date > calendarDay(maximumDate)) date = calendarDay(maximumDate);
  return date;
}

/** Повертає текстовий формат форми: ДД.ММ.РРРР для дати або ГГ:ХХ для часу. */
export function formatPickerValue(date: Date, mode: 'date' | 'time'): string {
  return mode === 'date'
    ? formatDateInput(date)
    : `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}
