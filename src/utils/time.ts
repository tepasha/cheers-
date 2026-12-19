/** Форматування часу для підписів повідомлень у вигляді годин і хвилин. */

/** "HH:MM" wall-clock label used for chat message timestamps */
export function formatClock(date: Date = new Date()): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}
