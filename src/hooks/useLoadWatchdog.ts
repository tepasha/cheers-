/** Таймер контролю завантаження: переводить вміст у стан помилки, якщо він не повідомив про готовність, і підтримує повторну спробу. */

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * For content that can fail without an error: a Google map whose API key is refused (wrong SHA-1, SDK disabled) just
 * stays an empty canvas and never reports that its tiles loaded. If `markLoaded` is not called within `timeoutMs`,
 * `failed` turns true. `retry` starts a new attempt; use `attempt` as the content's React key so it is mounted afresh.
 */
export function useLoadWatchdog(timeoutMs: number) {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    loaded.current = false;
    const timer = setTimeout(() => {
      if (!loaded.current) setFailed(true);
    }, timeoutMs);
    return () => clearTimeout(timer);
  }, [attempt, timeoutMs]);

  const markLoaded = useCallback(() => {
    loaded.current = true;
    setFailed(false);
  }, []);

  const retry = useCallback(() => {
    setFailed(false);
    setAttempt((n) => n + 1);
  }, []);

  return { attempt, failed, markLoaded, retry };
}
