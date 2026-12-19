/** TypeScript-контракт функції аналізу звіту залежностей із відповідного JavaScript-модуля. */

export function auditProblems(report: unknown, exceptions: Array<{ url: string; package: string; expiresAt: string }>, now?: Date): string[];
