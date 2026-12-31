import { format } from 'date-fns';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CalendarDays, Droplets, Milk, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { summarizeWrapped, yearStart, yearEnd } from '@/lib/wrapped';
import { subscribeToSessionRange } from '@/services/storage';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from './ui/dialog';
import ShareWrappedSlide from './ShareWrappedSlide';
import { Button } from './ui/button';

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
type Summary = ReturnType<typeof summarizeWrapped>;

function MonthlyChart({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  return (
    <figure className="w-full">
      <figcaption className="mb-4 mt-5 text-sm text-[#795d6c]">Milk by month (mL)</figcaption>
      <ul className="flex gap-1">
        {values.map((ml, i) => (
          <li key={i} className="flex-1 text-sm text-[#795d6c]" title={months[i] + ' · ' + ml.toLocaleString() + ' mL'}>
            <div aria-hidden className="mb-2 flex h-[clamp(8rem,23dvh,12rem)] items-end rounded-t-md bg-[#f1e7e2]">
              <div className="w-full rounded-t-md bg-[#874660]" style={{ height: ml / max * 100 + '%' }} />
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
    <div className="w-full divide-y divide-[#dfcfc9] text-left">
      {records.map(({ title, icon: Icon, value, date }) => (
        <div key={title} className="flex items-center gap-3 py-[clamp(0.5rem,calc(5dvh-1.25rem),1.75rem)]">
          <Icon aria-hidden strokeWidth={1.6} className="size-[clamp(1.75rem,10vw,2.75rem)] shrink-0 text-[#94586c]" />
          <div className="min-w-0 flex-1 pl-2">
            <h3 className="text-[clamp(0.875rem,4.4vw,1.125rem)] font-medium">{title}</h3>
            {date ? <>
              <p className="text-[clamp(1.625rem,10vw,3rem)] font-serif tracking-tight">{value}</p>
              <p className="text-sm text-[#795d6c]">{format(date, 'MMMM d, yyyy')}</p>
            </> : <p className="text-sm">No milk volume recorded yet.</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

function Heading() {
  return (
    <div className="pr-10">
      <DialogTitle className="text-lg font-semibold tracking-tight">Milk Pump Wrapped</DialogTitle>
      <DialogDescription className="mt-1 text-sm text-[#795d6c]">{new Date() < yearEnd ? '2026 so far' : 'Your 2026 in review'}</DialogDescription>
    </div>
  );
}

function Story({ summary }: { summary: Summary }) {
  const [step, setStep] = useState(0);
  const { days, count, totalMl, monthlyMl, minutes } = summary;
  const hours = Math.floor(minutes / 60);
  const metric = 'w-full font-serif text-[clamp(2rem,12vw,4rem)] leading-tight tracking-tight';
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
      <div className="relative flex grow">
        <div ref={slide} className="mx-auto flex w-full max-w-lg flex-col gap-4 px-[clamp(1.25rem,6vw,2rem)] py-5 font-[Arial,sans-serif]">
          <Heading />
          <div className="flex gap-2" aria-hidden>
            {[0, 1, 2, 3].map(i => <div key={i} className={`h-[3px] flex-1 rounded-full ${i <= step ? 'bg-[#71344e]' : 'bg-[#e9dcd8]'}`} />)}
          </div>
          <div aria-live="polite" aria-atomic="true" className="flex grow min-w-0 flex-col items-center justify-center gap-4 [@media(max-height:640px)]:gap-2 text-center text-lg [overflow-wrap:anywhere]">
            <span className="sr-only">Step {step + 1} of 4</span>
            {step === 0 && <>
              <img className="mb-3 h-[clamp(8rem,31dvh,17rem)] [@media(max-height:640px)]:h-[26dvh] object-contain" src="/wrapped-baby.webp" alt="" />
              <p className="w-full max-w-60">You pumped on</p>
              <h3 className={metric}>{days} {days === 1 ? 'day' : 'days'}</h3>
              <p className="w-full">{count.toLocaleString()} {count === 1 ? 'session' : 'sessions'} in all.</p>
            </>}
            {step === 1 && <>
              <p className="w-full max-w-60">Total milk pumped</p>
              <h3 className={metric}>{totalMl.toLocaleString()} mL</h3>
              <MonthlyChart values={monthlyMl} />
            </>}
            {step === 2 && <Highlights summary={summary} />}
            {step === 3 && <>
              <img className="mb-3 h-[clamp(8rem,31dvh,17rem)] [@media(max-height:640px)]:h-[26dvh] object-contain" src="/wrapped-bottle.webp" alt="" />
              <p className="w-full">Time spent pumping</p>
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

  return <>
    {result && result !== 'error' && result.summary.count > 0 ? (
      <Story summary={result.summary} />
    ) : (
      <div className="mx-auto flex w-full max-w-lg grow flex-col gap-5 p-5">
        <Heading />
        {result === 'error' ? <>
          <p role="alert">We couldn’t load your recap.</p>
          <Button onClick={() => { setResult(undefined); setAttempt(attempt + 1); }}>Try again</Button>
        </> : (
          <p role="status">{result ? 'No 2026 sessions to show yet. Your recap begins with your first saved session from 2026.' : 'Gathering your sessions…'}</p>
        )}
      </div>
    )}
    {result && result !== 'error' && result.cached &&
      <p role="status" className="mx-auto max-w-lg px-5 text-sm">Showing saved data from this device. Some sessions may be missing until you’re online.</p>}
  </>;
}

export default function Wrapped2026() {
  const { user } = useAuth();
  const now = new Date();
  if (!user || now < yearStart) return null;

  return (
    <Dialog>
      <DialogTrigger className="flex w-full items-center justify-between rounded-2xl bg-[#482339] px-5 py-4 text-left font-semibold text-white hover:bg-[#61334d]">
        Milk Pump Wrapped 2026
        <ArrowRight className="size-5" />
      </DialogTrigger>
      <DialogContent showCloseButton={false}
        className="top-0 left-0 block h-dvh max-w-none translate-x-0 translate-y-0 overflow-y-auto overscroll-contain rounded-none border-0 bg-[#fff9f3] p-0 text-[#482339] shadow-none sm:max-w-none">
        <div className="relative flex min-h-full flex-col gap-3 pt-[env(safe-area-inset-top)] pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Recap key={user.uid} uid={user.uid} />
          <DialogClose aria-label="Close" className="absolute top-[calc(env(safe-area-inset-top)+0.875rem)] right-[max(0.75rem,calc(50%-16rem))] grid size-11 place-items-center rounded-full hover:bg-black/5">
            <X className="size-5" />
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
