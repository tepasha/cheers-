/** Формування текстового звіту про помилку з технічним контекстом, який користувач може скопіювати для підтримки. */

/**
 * The text behind "Copy error" and the support e-mail on the Oops page. Technical details only: app version, platform,
 * where it happened and the error itself. No profile, location or message content, so the person can paste it
 * anywhere without leaking their data.
 */
export interface ErrorReportInput {
  /** Where it happened: a screen name ("MapScreen") or "app" */
  where: string;
  error?: unknown;
  /** Used when there is no exception, e.g. "Map tiles did not load within 15 s" */
  description?: string;
  componentStack?: string | null;
  appVersion?: string;
  platform?: string;
  osVersion?: string | number;
  now?: Date;
}

const MAX_STACK_LINES = 12;

const trimStack = (stack: string | null | undefined): string | undefined => {
  const lines = (stack ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return undefined;
  return lines.slice(0, MAX_STACK_LINES).join('\n') + (lines.length > MAX_STACK_LINES ? '\n…' : '');
};

function describe(error: unknown): { title: string; stack?: string } {
  if (error instanceof Error) return { title: `${error.name}: ${error.message}`, stack: trimStack(error.stack) };
  if (error === undefined) return { title: '' };
  return { title: typeof error === 'string' ? error : JSON.stringify(error) ?? String(error) };
}

export function formatErrorReport(input: ErrorReportInput): string {
  const { title, stack } = describe(input.error);
  const lines = [
    `Budmo! ${input.appVersion ?? '?'} · ${input.platform ?? '?'} ${input.osVersion ?? ''}`.trim(),
    `Time: ${(input.now ?? new Date()).toISOString()}`,
    `Where: ${input.where}`,
    ...(input.description ? [`What: ${input.description}`] : []),
    ...(title ? [`Error: ${title}`] : []),
    ...(stack ? ['', 'Stack:', stack] : []),
    ...(trimStack(input.componentStack) ? ['', 'Components:', trimStack(input.componentStack)!] : []),
  ];
  return lines.join('\n');
}
