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
  expect(screen.getByText('You logged 1 session on February 2.')).toBeVisible();
  click('Next slide');
  expect(screen.getByText('0.12 L')).toBeVisible();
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
  expect(screen.getByText('Most milk in one day')).toBeVisible();
  expect(screen.getByText('220 mL')).toBeVisible();
  expect(screen.getByText('190 mL')).toBeVisible();
  expect(screen.getByText('March 12, 2026')).toBeVisible();
  click('Next slide');
  expect(screen.getByText('1 hr 5 min')).toBeVisible();
  click('Next slide');
  expect(screen.getByLabelText('Next slide')).toBeDisabled();
  expect(screen.getByText('0.41 L')).toBeVisible();
  expect(screen.getByText('≈ 0.02 gallons · 19 L each')).toBeVisible();
  expect(screen.getByText('1 hr 5 min')).toBeVisible();
  expect(screen.getByText('220 mL')).toBeVisible();
  expect(screen.getByText('190 mL')).toBeVisible();
  expect(screen.getByText('Mar 12, 2026')).toBeVisible();
  expect(screen.getByText('2 sessions')).toBeVisible();
  expect(screen.getByText('3')).toBeVisible();
  expect(screen.getByText('2')).toBeVisible();
  expect(screen.getByText('Milk by month (L)')).toBeVisible();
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
  expect(captured).toHaveTextContent('0.12 L');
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
  fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Share' })).toBeEnabled());
  click('Share');
  await waitFor(() => expect(screen.getByRole('button', { name: 'Share' })).toBeEnabled());
  expect(share).toHaveBeenCalledOnce();
  expect(download).not.toHaveBeenCalled();
  expect(screen.queryByText('Save image')).toBeNull();
});

it('uses 19-liter gallons and shares the full recap on slide five', async () => {
  const share = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { ...navigator, share, canShare: () => true });
  openSlide();
  click('Next slide');
  expect(screen.getByText('< 0.01 gallons · 19 L each')).toBeVisible();
  const update = vi.mocked(subscribeToSessionRange).mock.calls[0][3];
  const records = Array.from({ length: 100 }, (_, i) => ({
    startedAt: new Date(2026, 0, 1 + Math.floor(i / 5), i % 5), duration: 15, volume: 190,
  }));
  act(() => update(records, false));
  expect(screen.getByText('19 L')).toBeVisible();
  expect(screen.getByText('1 gallon · 19 L each')).toBeVisible();
  for (let i = 0; i < 4; i++) fireEvent.keyDown(document, { key: 'ArrowRight' });
  await waitFor(() => expect(screen.getByRole('button', { name: 'Share my year' })).toBeEnabled());
  const captured = vi.mocked(toBlob).mock.calls.slice(-1)[0][0];
  for (const text of ['My year at the pump', '19 L', '1 gallon', 'Days20', 'Sessions100', '25 hr 0 min', 'Milk by month', '5 sessions', '950 mL', '190 mL']) {
    expect(captured).toHaveTextContent(text);
  }
  click('Share my year');
  await waitFor(() => expect(share).toHaveBeenCalledWith({
    files: [expect.objectContaining({ name: 'milk-pump-wrapped-2026-5.png' })],
  }));
});
