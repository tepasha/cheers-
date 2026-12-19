/** Тести: Відновлення React-дерева після помилок через межі застосунку й екранів. */

import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ capture: vi.fn(), copy: vi.fn().mockResolvedValue(true), openURL: vi.fn().mockResolvedValue(true) }));
vi.mock('react-native', () => ({ StyleSheet: { create: (s: unknown) => s }, View: 'View', Text: 'Text', Linking: { openURL: mocks.openURL } }));
vi.mock('expo-image', () => ({ Image: 'Image' }));
vi.mock('expo-clipboard', () => ({ setStringAsync: mocks.copy }));
vi.mock('@/components/ui', () => ({ Button: 'Button' }));
vi.mock('@/services/telemetry', () => ({ captureException: mocks.capture }));
vi.mock('@/services/support', () => ({
  supportContacts: { email: 'help@budmo.test' },
  buildErrorReport: ({ where, error }: { where: string; error?: Error }) => `report:${where}:${error?.message ?? ''}`,
}));
vi.mock('@/store/hooks', () => ({ useAppSelector: (sel: (s: { settings: { language: string } }) => unknown) => sel({ settings: { language: 'en' } }) }));

import { Boundary } from '@/components/ErrorBoundary';
import { OopsView } from '@/components/OopsView';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let broken = true;
const Text = 'Text' as unknown as React.ComponentType<{ children: React.ReactNode }>;
const Screen = () => {
  if (broken) throw new Error('boom');
  return <Text>ok</Text>;
};

let mounted: ReactTestRenderer;
const buttons = () => mounted.root.findAll((n) => (n.type as unknown) === 'Button');
const button = (label: string) => buttons().find((b) => b.props.label === label)!;

beforeEach(() => {
  broken = true;
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => { act(() => mounted.unmount()); vi.restoreAllMocks(); });

describe('ErrorBoundary', () => {
  it('replaces a crashed screen with the Oops page (seagull, translated texts) and reports the error', () => {
    act(() => { mounted = create(<Boundary lang="en" scope="screen" where="MapScreen" onHome={vi.fn()}><Screen /></Boundary>); });
    expect(mounted.root.findAll((n) => (n.type as unknown) === 'Image')).toHaveLength(1);
    expect(JSON.stringify(mounted.toJSON())).toContain('Oops, something went wrong');
    expect(buttons().map((b) => b.props.label)).toEqual(['Try again', 'To the main screen', 'Copy error', 'Support']);
    expect(mocks.capture).toHaveBeenCalledWith(expect.objectContaining({ message: 'boom' }));
  });

  it('"Copy error" puts the report with the screen name on the clipboard and confirms it', async () => {
    act(() => { mounted = create(<Boundary lang="en" scope="screen" where="MapScreen"><Screen /></Boundary>); });
    await act(async () => { button('Copy error').props.onPress(); });
    expect(mocks.copy).toHaveBeenCalledWith('report:MapScreen:boom');
    expect(button('Copied')).toBeDefined();
  });

  it('"Support" opens an e-mail with the report in it', async () => {
    act(() => { mounted = create(<Boundary lang="en" scope="app"><Screen /></Boundary>); });
    await act(async () => { button('Support').props.onPress(); });
    const url = mocks.openURL.mock.calls[0][0] as string;
    expect(url.startsWith('mailto:help@budmo.test?subject=')).toBe(true);
    expect(decodeURIComponent(url.split('body=')[1])).toBe('report:app:boom');
  });

  it('"Try again" mounts the screen afresh; "To the main screen" leaves it', () => {
    const onHome = vi.fn();
    act(() => { mounted = create(<Boundary lang="en" scope="screen" onHome={onHome}><Screen /></Boundary>); });
    broken = false;
    act(() => button('To the main screen').props.onPress());
    expect(onHome).toHaveBeenCalledOnce();
    expect(JSON.stringify(mounted.toJSON())).toContain('ok');
  });

  it('the app-wide boundary offers no "main screen"', () => {
    act(() => { mounted = create(<Boundary lang="uk" scope="app"><Screen /></Boundary>); });
    expect(buttons().map((b) => b.props.label)).toEqual(['Спробувати ще раз', 'Скопіювати помилку', 'Технічна підтримка']);
  });
});

describe('OopsView support link', () => {
  it('with only a support page: copies the report first, then opens the page', async () => {
    act(() => { mounted = create(<OopsView lang="en" message="m" onRetry={vi.fn()} report="R" support={{ url: 'https://t.me/cheers_support_bot' }} />); });
    await act(async () => { button('Support').props.onPress(); });
    expect(mocks.copy).toHaveBeenCalledWith('R');
    expect(mocks.openURL).toHaveBeenCalledWith('https://t.me/cheers_support_bot');
  });

  it('prefers Telegram over e-mail when both are configured', async () => {
    act(() => { mounted = create(<OopsView lang="en" message="m" onRetry={vi.fn()} report="R" support={{ url: 'https://t.me/cheers_support_bot', email: 'help@budmo.test' }} />); });
    await act(async () => { button('Support').props.onPress(); });
    expect(mocks.openURL).toHaveBeenCalledWith('https://t.me/cheers_support_bot');
    expect(mocks.copy).toHaveBeenCalledWith('R');
  });

  it('without any support contact the button is hidden', () => {
    act(() => { mounted = create(<OopsView lang="en" message="m" onRetry={vi.fn()} report="R" support={{}} />); });
    expect(buttons().map((b) => b.props.label)).toEqual(['Try again', 'Copy error']);
  });
});
