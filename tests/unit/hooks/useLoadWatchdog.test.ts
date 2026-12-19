/** Тести: Таймаут завантаження, підтвердження готовності й повторна спроба. */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { useLoadWatchdog } from '@/hooks/useLoadWatchdog';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Watchdog = ReturnType<typeof useLoadWatchdog>;
let latest: Watchdog;
let mounted: ReactTestRenderer;
const Probe = ({ timeout, report }: { timeout: number; report: (w: Watchdog) => void }) => {
  report(useLoadWatchdog(timeout));
  return null;
};

beforeEach(() => {
  vi.useFakeTimers();
  act(() => { mounted = create(createElement(Probe, { timeout: 1000, report: (w) => { latest = w; } })); });
});
afterEach(() => {
  act(() => mounted.unmount());
  vi.useRealTimers();
});

describe('useLoadWatchdog', () => {
  it('reports a failure when nothing loads in time (a map with a refused API key)', () => {
    act(() => { vi.advanceTimersByTime(999); });
    expect(latest.failed).toBe(false);
    act(() => { vi.advanceTimersByTime(1); });
    expect(latest.failed).toBe(true);
  });

  it('stays healthy once the content reports it loaded', () => {
    act(() => { vi.advanceTimersByTime(500); latest.markLoaded(); });
    act(() => { vi.advanceTimersByTime(5000); });
    expect(latest.failed).toBe(false);
  });

  it('a retry clears the failure, bumps the attempt and watches again', () => {
    act(() => { vi.advanceTimersByTime(1000); });
    expect(latest.failed).toBe(true);
    act(() => latest.retry());
    expect(latest).toMatchObject({ failed: false, attempt: 1 });
    act(() => { vi.advanceTimersByTime(1000); });
    expect(latest.failed).toBe(true);
  });

  it('a late load after the failure recovers', () => {
    act(() => { vi.advanceTimersByTime(1000); });
    act(() => latest.markLoaded());
    expect(latest.failed).toBe(false);
  });
});
