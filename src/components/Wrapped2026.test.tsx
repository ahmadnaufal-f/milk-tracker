import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { subscribeToSessionRange } from '@/services/storage';
import { toBlob } from 'html-to-image';
import Wrapped2026 from './Wrapped2026';

vi.mock('html-to-image', () => ({ toBlob: vi.fn(async () => new Blob(['png'])) }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { uid: 'guest' } }) }));
vi.mock('@/services/storage', () => ({ subscribeToSessionRange: vi.fn() }));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.mocked(subscribeToSessionRange).mockReset();
});

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

it('loads on demand, updates cached data and cleans up after the story', () => {
  vi.setSystemTime(new Date(2026, 7, 1));
  const unsubscribe = vi.fn();
  vi.mocked(subscribeToSessionRange).mockReturnValue(unsubscribe);
  render(<Wrapped2026 />);
  expect(subscribeToSessionRange).not.toHaveBeenCalled();
  click('Milk Pump Wrapped 2026');
  expect(screen.getByText('2026 so far')).toBeVisible();
  expect(subscribeToSessionRange).toHaveBeenCalledWith('guest', new Date(2026, 0, 1), new Date(2027, 0, 1), expect.any(Function), expect.any(Function));
  const update = vi.mocked(subscribeToSessionRange).mock.calls[0][3];
  act(() => update([], true));
  expect(screen.getByText(/Some sessions may be missing/)).toBeVisible();
  expect(screen.getByText(/No 2026 sessions/)).toBeVisible();
  act(() => update([{ startedAt: new Date(2026, 1, 2), duration: 65, volume: 120 }], false));
  expect(screen.queryByText(/Some sessions may be missing/)).toBeNull();
  expect(screen.getByText('1 day')).toBeVisible();
  click('Next slide');
  expect(screen.getByText('120 mL')).toBeVisible();
  click('Previous slide');
  click('Next slide');
  click('Next slide');
  expect(screen.getByText('1 session')).toBeVisible();
  expect(screen.getAllByText('February 2, 2026')).toHaveLength(3);
  act(() => update([
    { startedAt: new Date(2026, 1, 2), duration: 20, volume: 120 },
    { startedAt: new Date(2026, 1, 2, 17), duration: 25, volume: 100 },
    { startedAt: new Date(2026, 2, 12), duration: 20, volume: 190 },
  ], false));
  expect(screen.getByText('2 sessions')).toBeVisible();
  expect(screen.getAllByText('February 2, 2026')).toHaveLength(2);
  expect(screen.getByText('Your biggest milk day')).toBeVisible();
  expect(screen.getByText('220 mL')).toBeVisible();
  expect(screen.getByText('190 mL')).toBeVisible();
  expect(screen.getByText('March 12, 2026')).toBeVisible();
  click('Next slide');
  expect(screen.getByText('1 hr 5 min')).toBeVisible();
  click('Close');
  expect(unsubscribe).toHaveBeenCalledOnce();
});

it('can retry a failed yearly read', () => {
  vi.setSystemTime(new Date(2027, 0, 1));
  vi.mocked(subscribeToSessionRange).mockReturnValue(vi.fn());
  render(<Wrapped2026 />);
  click('Milk Pump Wrapped 2026');
  expect(screen.getByText('Your 2026 in review')).toBeVisible();
  act(() => vi.mocked(subscribeToSessionRange).mock.calls[0][4]());
  click('Try again');
  expect(subscribeToSessionRange).toHaveBeenCalledTimes(2);
});

function openSlide() {
  vi.setSystemTime(new Date(2026, 7, 1));
  vi.mocked(subscribeToSessionRange).mockReturnValue(vi.fn());
  render(<Wrapped2026 />);
  click('Milk Pump Wrapped 2026');
  const update = vi.mocked(subscribeToSessionRange).mock.calls[0][3];
  act(() => update([{ startedAt: new Date(2026, 1, 2), duration: 65, volume: 120 }], false));
}

it('shares only the current slide as a PNG and respects arrow key boundaries', async () => {
  const share = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { ...navigator, share, canShare: () => true });
  openSlide();
  expect(screen.getByLabelText('Previous slide')).toBeDisabled();
  fireEvent.keyDown(document, { key: 'ArrowRight' });
  await waitFor(() => expect(screen.getByRole('button', { name: 'Share' })).toBeEnabled());
  const captured = vi.mocked(toBlob).mock.calls.slice(-1)[0]?.[0];
  expect(captured).toHaveTextContent('Milk Pump Wrapped');
  expect(captured).toHaveTextContent('120 mL');
  expect(captured).not.toHaveTextContent('Share');
  expect(share).not.toHaveBeenCalled();
  click('Share');
  await waitFor(() => expect(share).toHaveBeenCalledWith({
    files: [expect.objectContaining({ name: 'milk-pump-wrapped-2026-2.png', type: 'image/png' })],
  }));
  fireEvent.keyDown(document, { key: 'ArrowLeft' });
  expect(screen.getByText('1 day')).toBeVisible();
});

it('allows retry after a capture error and never downloads on share cancellation', async () => {
  const share = vi.fn().mockRejectedValue(new DOMException('Cancelled', 'AbortError'));
  vi.stubGlobal('navigator', { ...navigator, share, canShare: () => true });
  const download = vi.spyOn(HTMLAnchorElement.prototype, 'click');
  vi.mocked(toBlob).mockRejectedValueOnce(new Error('capture failed'));
  openSlide();
  fireEvent.click(await screen.findByRole('button', { name: 'Retry capture' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Share' })).toBeEnabled());
  click('Share');
  await waitFor(() => expect(screen.getByRole('button', { name: 'Share' })).toBeEnabled());
  expect(share).toHaveBeenCalledOnce();
  expect(download).not.toHaveBeenCalled();
  expect(screen.queryByText('Save image')).toBeNull();
});
