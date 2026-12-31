import { format } from 'date-fns';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CalendarDays, Droplets, Milk, Sparkles } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { summarizeWrapped, yearStart, yearEnd } from '@/lib/wrapped';
import { subscribeToSessionRange } from '@/services/storage';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from './ui/dialog';
import ShareWrappedSlide from './ShareWrappedSlide';
import { Button } from './ui/button';

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
type Summary = ReturnType<typeof summarizeWrapped>;

function MonthlyChart({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  return (
    <figure className="w-full">
      <figcaption className="mb-3 mt-1 text-lg">Milk by month (mL)</figcaption>
      <ul className="flex gap-1">
        {values.map((ml, i) => (
          <li key={i} className="flex-1 text-sm text-purple-900/80" title={months[i] + ' · ' + ml.toLocaleString() + ' mL'}>
            <div aria-hidden className="mb-2 flex h-[clamp(8rem,23dvh,12rem)] items-end rounded-full bg-purple-100">
              <div className="w-full rounded-full bg-linear-to-b from-purple-400 to-purple-600" style={{ height: ml / max * 100 + '%' }} />
            </div>
            <span aria-hidden>{months[i][0]}</span>
            <span className="sr-only">{months[i]} {ml.toLocaleString()} mL</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

function Highlights({ summary }: { summary: Summary }) {
  const { busiestDay, biggestMilkDay, largestPump } = summary;
  if (!busiestDay) return null;
  const records = [
    { title: 'Your busiest day', icon: CalendarDays, date: busiestDay.date,
      value: busiestDay.sessions + (busiestDay.sessions === 1 ? ' session' : ' sessions') },
    { title: 'Your biggest milk day', icon: Droplets, date: biggestMilkDay?.date,
      value: biggestMilkDay && biggestMilkDay.ml.toLocaleString() + ' mL' },
    { title: 'Your biggest single pump', icon: Milk, date: largestPump?.date,
      value: largestPump && largestPump.ml.toLocaleString() + ' mL' },
  ];
  return (
    <div className="w-full divide-y-2 divide-purple-200 text-left">
      {records.map(({ title, icon: Icon, value, date }) => (
        <div key={title} className="flex items-center gap-3 py-[clamp(0.5rem,calc(5dvh-1.25rem),1.75rem)]">
          <Icon aria-hidden strokeWidth={1.6} className="size-[clamp(1.75rem,10vw,2.75rem)] shrink-0 text-purple-700" />
          <div className="min-w-0 flex-1 border-l-2 border-purple-200 pl-3">
            <h3 className="text-[clamp(0.875rem,4.4vw,1.125rem)] font-bold">{title}</h3>
            {date ? <>
              <p className="text-[clamp(1.625rem,8.6vw,2.375rem)] font-extrabold tracking-tight text-purple-800">{value}</p>
              <p className="text-base font-medium text-purple-900/80">{format(date, 'MMMM d, yyyy')}</p>
            </> : <p className="text-sm">No milk volume recorded yet.</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

function Heading() {
  return (
    <div className="pr-5">
      <DialogTitle className="text-[clamp(1.125rem,5.5vw,1.4rem)] font-extrabold tracking-tight">Milk Pump Wrapped</DialogTitle>
      <DialogDescription className="mt-2 text-lg font-semibold text-purple-800/80">{new Date() < yearEnd ? '2026 so far' : 'Your 2026 in review'}</DialogDescription>
    </div>
  );
}

function Story({ summary }: { summary: Summary }) {
  const [step, setStep] = useState(0);
  const { days, count, totalMl, monthlyMl, minutes } = summary;
  const hours = Math.floor(minutes / 60);
  const metric = 'w-full text-[clamp(1.75rem,10.5vw,3.125rem)] leading-tight font-extrabold tracking-tight text-purple-800';
  const slide = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key === 'ArrowLeft') setStep(current => Math.max(0, current - 1));
      if (event.key === 'ArrowRight') setStep(current => Math.min(3, current + 1));
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      <div className="relative -mx-[var(--inset)] -mt-[var(--inset)]">
        <div ref={slide} className="font-[Arial,sans-serif] grid grid-cols-1 gap-4 p-[var(--inset)] [@media(max-height:640px)]:gap-2">
          <Heading />
          <div className="flex gap-2" aria-hidden>
            {[0, 1, 2, 3].map(i => <div key={i} className={`h-2 flex-1 rounded-full ${i <= step ? 'bg-purple-600' : 'bg-purple-200'}`} />)}
          </div>
          <div aria-live="polite" aria-atomic="true" className="flex min-h-[clamp(18rem,51dvh,29rem)] min-w-0 flex-col items-center justify-center gap-4 [@media(max-height:640px)]:gap-2 text-center text-xl font-semibold [overflow-wrap:anywhere]">
            <span className="sr-only">Step {step + 1} of 4</span>
            {step === 0 && <>
              <img className="mb-2 h-[clamp(8rem,24dvh,13rem)] object-contain" src="/wrapped-baby.webp" alt="" />
              <p className="w-full max-w-60">You logged pumping sessions on</p>
              <h3 className={metric}>{days} {days === 1 ? 'day' : 'days'}</h3>
              <p className="w-full">{count.toLocaleString()} {count === 1 ? 'session' : 'sessions'} in all.</p>
            </>}
            {step === 1 && <>
              <p className="w-full max-w-52">Drop by drop, you recorded</p>
              <h3 className={metric}>{totalMl.toLocaleString()} mL</h3>
              <MonthlyChart values={monthlyMl} />
            </>}
            {step === 2 && <Highlights summary={summary} />}
            {step === 3 && <>
              <img className="mb-2 h-[clamp(8rem,24dvh,13rem)] object-contain" src="/wrapped-bottle.webp" alt="" />
              <p className="w-full">Your time spent pumping</p>
              <h3 className={metric}>{hours > 0 && hours + ' hr '}{minutes % 60} min</h3>
              <p className="w-full max-w-64">Thank you for every minute of care.</p>
            </>}
          </div>
        </div>
        <button type="button" aria-label="Previous slide" disabled={step === 0}
          className="absolute inset-y-0 left-0 w-1/2 cursor-pointer disabled:cursor-default focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-purple-600"
          onClick={() => setStep(step - 1)} />
        <button type="button" aria-label="Next slide" disabled={step === 3}
          className="absolute inset-y-0 right-0 w-1/2 cursor-pointer disabled:cursor-default focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-purple-600"
          onClick={() => setStep(step + 1)} />
      </div>
      <ShareWrappedSlide key={step} slide={slide} step={step} summary={summary} />
    </>
  );
}

function Recap({ uid }: { uid: string }) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ summary: Summary; cached: boolean } | 'error'>();
  useEffect(() => subscribeToSessionRange(uid, yearStart, yearEnd,
    (sessions, cached) => setResult({ summary: summarizeWrapped(sessions), cached }),
    () => setResult('error'),
  ), [uid, attempt]);

  if (!result) return <><Heading /><p role="status">Gathering your sessions…</p></>;
  if (result === 'error') return <>
    <Heading />
    <p role="alert">We couldn’t load your recap.</p>
    <Button onClick={() => { setResult(undefined); setAttempt(attempt + 1); }}>Try again</Button>
  </>;
  return <>
    {result.summary.count ? <Story summary={result.summary} /> : (
      <><Heading /><p role="status">No 2026 sessions to show yet. Your recap begins with your first saved session from 2026.</p></>
    )}
    {result.cached && <p role="status" className="text-sm">Showing saved data from this device. Some sessions may be missing until you’re online.</p>}
  </>;
}

export default function Wrapped2026() {
  const { user } = useAuth();
  const now = new Date();
  if (!user || now < yearStart) return null;

  return (
    <Dialog>
      <DialogTrigger className="flex w-full items-center gap-3 rounded-3xl bg-linear-to-r from-purple-900 to-violet-700 p-4 text-left font-semibold text-white shadow-md">
        <Sparkles className="text-amber-200" />
        Milk Pump Wrapped 2026
        <ArrowRight className="ml-auto" />
      </DialogTrigger>
      <DialogContent className="max-h-[94dvh] max-w-[min(24rem,calc(100%-1.5rem))] grid-cols-1 [@media(max-height:640px)]:gap-2 overflow-y-auto rounded-[2rem] border-purple-100 bg-linear-to-b from-purple-50 via-white to-pink-50 [--inset:clamp(1rem,5vw,1.5rem)] p-[var(--inset)] [&_[data-slot=dialog-close]]:z-10 [&_[data-slot=dialog-close]]:size-9 [&_[data-slot=dialog-close]]:grid [&_[data-slot=dialog-close]]:place-items-center [&_[data-slot=dialog-close]]:top-2 [&_[data-slot=dialog-close]]:right-2 text-[#38143f] shadow-xl sm:max-w-sm">
        <Recap key={user.uid} uid={user.uid} />
      </DialogContent>
    </Dialog>
  );
}
