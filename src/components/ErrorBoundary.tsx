/** Межі React-помилок для застосунку й окремих екранів: показують сторінку відновлення та дають повторно змонтувати вміст. */

import React from 'react';
import { tr } from '../services/i18nService';
import { useAppSelector } from '../store/hooks';
import type { AppLanguage } from '../types';
import { OopsView } from './OopsView';
import { captureException } from '../services/telemetry';
import { buildErrorReport } from '../services/support';

interface Props {
  lang: AppLanguage;
  /** Where the boundary sits: the whole app, or one screen (the tab bar and the rest of the app stay usable) */
  scope: 'app' | 'screen';
  /** Screen scope only: leave the broken screen for the first tab */
  onHome?: () => void;
  /** Name for the error report: the screen ("MapScreen"); the app scope reports "app" */
  where?: string;
  children: React.ReactNode;
}

interface State {
  error: Error | null;
  componentStack?: string | null;
  /** Bumped on retry: the subtree is mounted afresh (for the app scope including the navigator, so it starts from the first tab) */
  attempt: number;
}

/**
 * Last line of defence for render errors: without it, one exception anywhere in the tree unmounts the whole app and
 * a release build closes. Data from other users is validated where it is read (logic/cloudData), so reaching this
 * screen means a bug, not bad input; the person can carry on with a fresh tree. Shows the "Oops" page (OopsView).
 */
export class Boundary extends React.Component<Props, State> {
  state: State = { error: null, attempt: 0 };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    captureException(error);
    this.setState({ componentStack: info.componentStack });
    console.error(`[ErrorBoundary:${this.props.scope}] render failed:`, error, info.componentStack);
  }

  private retry = () => this.setState((s) => ({ error: null, componentStack: null, attempt: s.attempt + 1 }));

  private home = () => {
    this.retry();
    this.props.onHome?.();
  };

  render() {
    const { lang, scope, onHome, where, children } = this.props;
    const { error, componentStack } = this.state;
    if (!error) return <React.Fragment key={this.state.attempt}>{children}</React.Fragment>;
    return (
      <OopsView
        lang={lang}
        message={
          scope === 'app'
            ? tr('Застосунок натрапив на помилку. Ваші дані збережені, спробуйте ще раз.', lang)
            : tr('Цей екран натрапив на помилку. Ваші дані збережені: спробуйте ще раз або поверніться на головну.', lang)
        }
        onRetry={this.retry}
        onHome={scope === 'screen' && onHome ? this.home : undefined}
        report={buildErrorReport({ where: where ?? scope, error, componentStack })}
      />
    );
  }
}

/** The app-wide boundary in the user's language. Mount it inside the store Provider. */
export function ErrorBoundary({ children }: { children: React.ReactNode }) {
  const lang = useAppSelector((s) => s.settings.language);
  return <Boundary lang={lang} scope="app">{children}</Boundary>;
}

/** One screen's boundary: a crash there shows the Oops page in place of that screen only */
export function ScreenErrorBoundary({ children, onHome, where }: { children: React.ReactNode; onHome?: () => void; where?: string }) {
  const lang = useAppSelector((s) => s.settings.language);
  return <Boundary lang={lang} scope="screen" onHome={onHome} where={where}>{children}</Boundary>;
}

/**
 * Wraps a navigator screen component in its own boundary ("To the main screen" opens the first tab). `name` goes into
 * the error report; passed explicitly because release builds minify function names.
 */
export function withScreenBoundary<P extends object>(Screen: React.ComponentType<P>, name: string, onHome?: () => void): React.ComponentType<P> {
  const Wrapped = (props: P) => (
    <ScreenErrorBoundary onHome={onHome} where={name}>
      <Screen {...props} />
    </ScreenErrorBoundary>
  );
  Wrapped.displayName = `withScreenBoundary(${name})`;
  return Wrapped;
}
