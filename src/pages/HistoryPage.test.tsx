import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import HistoryPage from './HistoryPage';

vi.mock('@/components/BasePage', () => ({ default: ({ children }: React.PropsWithChildren) => children }));
vi.mock('@/components/Wrapped2026', () => ({ default: () => null }));
vi.mock('@/components/TrackerListCard', () => ({
  default: ({ date }: { date: Date }) => <p>Daily log {date.toDateString()}</p>,
}));
vi.mock('@/components/MonthlySummaryCard', () => ({
  default: ({ date }: { date: Date }) => <p>Summary {date.toDateString()}</p>,
}));

afterEach(() => vi.useRealTimers());

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));

it('jumps to a leap month, updates both cards and retains daily navigation', () => {
  vi.setSystemTime(new Date(2026, 2, 31, 12));
  render(<HistoryPage />);
  click(/March 31, 2026/);
  expect(button('March 2026')).toHaveAttribute('aria-pressed', 'true');
  expect(button('April 2026')).toBeDisabled();
  expect(button('Next year')).toBeDisabled();
  click('Previous year');
  click('Previous year');
  click('February 2024');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByText('Daily log Thu Feb 29 2024')).toBeVisible();
  expect(screen.getByText('Summary Thu Feb 01 2024')).toBeVisible();
  click('Next day');
  expect(screen.getByText('Daily log Fri Mar 01 2024')).toBeVisible();
  expect(screen.getByText('Summary Fri Mar 01 2024')).toBeVisible();
  click('Previous day');
  click(/February 29, 2024/);
  click('Today');
  expect(button('Next day')).toBeDisabled();
  expect(screen.getByText('Daily log Tue Mar 31 2026')).toBeVisible();
});

it('discards browsed years on dismissal, preserves the day and caps the current month at today', () => {
  vi.setSystemTime(new Date(2026, 4, 1, 12));
  render(<HistoryPage />);
  click('Previous day');
  click(/April 30, 2026/);
  click('Previous year');
  fireEvent.keyDown(document, { key: 'Escape' });
  click(/April 30, 2026/);
  click('March 2026');
  click(/March 30, 2026/);
  click('May 2026');
  expect(button(/May 1, 2026/)).toBeVisible();
  expect(button('Next day')).toBeDisabled();
});
