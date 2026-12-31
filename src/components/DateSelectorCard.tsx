import { useState } from 'react';
import { addDays, addMonths, format, min, startOfToday, subDays } from 'date-fns';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';

interface DateSelectorCardProps {
  date: Date;
  onDateChange: (date: Date) => void;
}

export default function DateSelectorCard({ date, onDateChange }: DateSelectorCardProps) {
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(date.getFullYear());
  const today = startOfToday();

  function selectDate(next: Date) {
    onDateChange(min([next, today]));
    setOpen(false);
  }

  return (
    <Card className="w-full rounded-3xl border-purple-300 bg-purple-50 p-2 shadow-md">
      <div className="flex items-center justify-between text-purple-900">
        <Button variant="ghost" size="icon" aria-label="Previous day"
          className="size-11" onClick={() => onDateChange(subDays(date, 1))}>
          <ChevronLeft />
        </Button>
        <Popover open={open} onOpenChange={next => {
          if (next) setYear(date.getFullYear());
          setOpen(next);
        }}>
          <PopoverTrigger asChild>
            <button type="button" className="flex min-h-11 items-center gap-1 rounded-xl px-1 font-medium hover:bg-purple-100 sm:text-lg"
              aria-label={format(date, 'MMMM d, yyyy') + ', choose month and year'}>
              {format(date, 'MMMM d, yyyy')}
              <ChevronDown className="size-4 shrink-0" />
            </button>
          </PopoverTrigger>
          <PopoverContent aria-label="Choose month and year" collisionPadding={12} sideOffset={10}
            className="max-h-[var(--radix-popover-content-available-height)] w-80 max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-3xl border-purple-200 bg-white p-3 text-purple-950 shadow-lg">
            <div className="mb-2 flex items-center justify-between">
              <Button variant="ghost" size="icon" className="size-11" aria-label="Previous year"
                onClick={() => setYear(year - 1)}>
                <ChevronLeft />
              </Button>
              <span aria-live="polite" className="text-lg font-semibold tabular-nums">{year}</span>
              <Button variant="ghost" size="icon" className="size-11" aria-label="Next year"
                disabled={year >= today.getFullYear()} onClick={() => setYear(year + 1)}>
                <ChevronRight />
              </Button>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {Array.from({ length: 12 }, (_, index) => {
                const month = new Date(year, index, 1);
                const selected = year === date.getFullYear() && index === date.getMonth();
                const offset = (year - date.getFullYear()) * 12 + index - date.getMonth();
                return (
                  <button key={index} type="button" aria-pressed={selected} aria-label={format(month, 'MMMM yyyy')}
                    disabled={month > today} onClick={() => selectDate(addMonths(date, offset))}
                    className="h-11 rounded-xl font-medium hover:bg-purple-50 aria-pressed:bg-purple-800 aria-pressed:text-white disabled:opacity-30">
                    {format(month, 'MMM')}
                  </button>
                );
              })}
            </div>
            <Button variant="ghost" className="mt-2 h-11 w-full border-t border-purple-100 text-purple-800"
              onClick={() => selectDate(today)}>Today</Button>
          </PopoverContent>
        </Popover>
        <Button variant="ghost" size="icon" aria-label="Next day" disabled={date >= today}
          className="size-11" onClick={() => onDateChange(addDays(date, 1))}>
          <ChevronRight />
        </Button>
      </div>
    </Card>
  );
}
