import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ capture: vi.fn() }));
vi.mock('react-native', () => ({ StyleSheet: { create: (s: unknown) => s }, View: 'View', Text: 'Text' }));
vi.mock('expo-image', () => ({ Image: 'Image' }));
vi.mock('@/components/ui', () => ({ Button: 'Button' }));
vi.mock('@/services/telemetry', () => ({ captureException: mocks.capture }));
vi.mock('@/store/hooks', () => ({ useAppSelector: (sel: (s: { settings: { language: string } }) => unknown) => sel({ settings: { language: 'en' } }) }));

import { Boundary } from '@/components/ErrorBoundary';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let broken = true;
const Screen = () => {
  if (broken) throw new Error('boom');
  return <Text>ok</Text>;
};
const Text = 'Text' as unknown as React.ComponentType<{ children: React.ReactNode }>;

let mounted: ReactTestRenderer;
const buttons = () => mounted.root.findAll((n) => (n.type as unknown) === 'Button');

beforeEach(() => {
  broken = true;
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => { act(() => mounted.unmount()); vi.restoreAllMocks(); });

describe('ErrorBoundary', () => {
  it('replaces a crashed screen with the Oops page (seagull, translated title) and reports the error', () => {
    const onHome = vi.fn();
    act(() => { mounted = create(<Boundary lang="en" scope="screen" onHome={onHome}><Screen /></Boundary>); });
    expect(mounted.root.findAll((n) => (n.type as unknown) === 'Image')).toHaveLength(1);
    expect(JSON.stringify(mounted.toJSON())).toContain('Oops, something went wrong');
    expect(buttons().map((b) => b.props.label)).toEqual(['Try again', 'To the main screen']);
    expect(mocks.capture).toHaveBeenCalledWith(expect.objectContaining({ message: 'boom' }));
  });

  it('"Try again" mounts the screen afresh', () => {
    act(() => { mounted = create(<Boundary lang="en" scope="screen"><Screen /></Boundary>); });
    broken = false;
    act(() => buttons()[0].props.onPress());
    expect(JSON.stringify(mounted.toJSON())).toContain('ok');
  });

  it('"To the main screen" leaves the broken screen', () => {
    const onHome = vi.fn();
    act(() => { mounted = create(<Boundary lang="en" scope="screen" onHome={onHome}><Screen /></Boundary>); });
    broken = false;
    act(() => buttons()[1].props.onPress());
    expect(onHome).toHaveBeenCalledOnce();
  });

  it('the app-wide boundary offers only a retry', () => {
    act(() => { mounted = create(<Boundary lang="uk" scope="app"><Screen /></Boundary>); });
    expect(buttons().map((b) => b.props.label)).toEqual(['Спробувати ще раз']);
    expect(JSON.stringify(mounted.toJSON())).toContain('Упс, щось пішло не так');
  });
});
