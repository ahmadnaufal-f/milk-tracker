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

const slideCount = 5;
const litersPerGallon = 19;

function formatLiters(ml: number) {
  const liters = ml / 1000;
  return liters.toLocaleString(undefined, { maximumFractionDigits: liters < 1 ? 3 : 2 }) + ' L';
}

function gallonLabel(ml: number) {
  const gallons = ml / (litersPerGallon * 1000);
  if (gallons > 0 && gallons < 0.01) return '< 0.01 gallons';
  const rounded = Number(gallons.toFixed(2));
  const prefix = rounded === gallons ? '' : '≈ ';
  return prefix + rounded.toLocaleString() + (rounded === 1 ? ' gallon' : ' gallons');
}

function PumpedVolume({ ml, compact = false }: { ml: number; compact?: boolean }) {
  return (
    <div className={compact ? 'flex w-full items-center justify-between text-left' : 'w-full'}>
      <div>
        <p className={compact ? 'text-sm' : 'text-lg'}>{compact ? 'I pumped' : ml ? 'It all added up to' : 'Milk logged so far'}</p>
        <h3 className={compact
          ? 'font-serif text-[clamp(2rem,10vw,3.5rem)] leading-tight tracking-tight'
          : 'my-2 font-serif text-[clamp(3rem,16vw,5rem)] leading-tight tracking-tight'}>
          {formatLiters(ml)}
        </h3>
        <p className={compact ? 'text-sm' : 'text-xl'}>{gallonLabel(ml)} · {litersPerGallon} L each</p>
      </div>
      {compact && <img className="size-[clamp(4rem,23vw,7rem)] object-contain" src="/wrapped-baby.webp" alt="" />}
    </div>
  );
}

function GallonIllustration({ ml }: { ml: number }) {
  const gallons = ml / (litersPerGallon * 1000);
  // Group large totals so the bottles stay legible on narrow phones.
  const perIcon = Math.max(1, Math.ceil(gallons / 10));
  const count = Math.ceil(gallons / perIcon);
  if (!count) return null;
  return (
    <div aria-hidden className="flex w-full flex-wrap justify-center gap-1">
      {Array.from({ length: count }, (_, i) => {
        const fill = Math.min(1, gallons / perIcon - i);
        return (
          <svg key={i} viewBox="0 0 34 52" className="w-[8.5%] max-w-10" fill="none">
            <path fill="#874660" d="M11 4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4H11z" />
            <path fill="#efded9" d="M12 9h10v3c0 4 9 4 9 12v22q0 4-4 4H7q-4 0-4-4V24c0-8 9-8 9-12z" />
            <rect x="5" y={48 - 26 * fill} width="24" height={26 * fill} rx="2" fill="#b66d79" />
            <path stroke="#fff9f3" strokeWidth="1.5" d="M3 28h28M3 42h28" />
          </svg>
        );
      })}
      {perIcon > 1 && <p className="w-full text-xs text-[#795d6c]">{perIcon} gallons per icon</p>}
    </div>
  );
}

function MonthlyChart({ values, compact = false }: { values: number[]; compact?: boolean }) {
  const max = Math.max(1, ...values);
  return (
    <figure className="w-full">
      <figcaption className={compact ? 'mb-1 text-xs text-[#795d6c]' : 'mb-4 mt-3 text-sm text-[#795d6c] [@media(max-height:640px)]:my-1'}>Milk by month (L)</figcaption>
      <ul className="flex gap-1">
        {values.map((ml, i) => (
          <li key={i} className="flex-1 text-sm text-[#795d6c]" title={months[i] + ' · ' + formatLiters(ml)}>
            <div aria-hidden className={`flex items-end rounded-t-md bg-[#f1e7e2] ${compact ? 'h-[clamp(2rem,calc(14dvh-3rem),6rem)]' : 'mb-2 h-[clamp(6rem,20dvh,12rem)] [@media(max-height:640px)]:h-[13dvh]'}`}>
              <div className="w-full rounded-t-md bg-[#874660]" style={{ height: ml / max * 100 + '%' }} />
            </div>
            <span aria-hidden>{months[i][0]}</span>
            <span className="sr-only">{months[i]} {formatLiters(ml)}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

function Highlights({ summary, compact = false }: { summary: Summary; compact?: boolean }) {
  const { busiestDay, biggestMilkDay, largestPump } = summary;
  if (!busiestDay) return null;
  const records = [
    { title: compact ? 'My busiest day' : 'Your busiest day at the pump', icon: CalendarDays, date: busiestDay.date,
      value: busiestDay.sessions + (busiestDay.sessions === 1 ? ' session' : ' sessions') },
    { title: 'Most milk in one day', icon: Droplets, date: biggestMilkDay?.date,
      value: biggestMilkDay && biggestMilkDay.ml.toLocaleString() + ' mL' },
    { title: 'Most milk in one session', icon: Milk, date: largestPump?.date,
      value: largestPump && largestPump.ml.toLocaleString() + ' mL' },
  ];
  if (compact) return (
    <dl className="w-full divide-y divide-[#dfcfc9] text-left text-sm">
      {records.map(({ title, value, date }) => (
        <div key={title} className="flex items-center justify-between gap-2 py-[clamp(0.25rem,calc(3dvh-0.8rem),1rem)]">
          <dt>{title}{date && <span className="block text-xs text-[#795d6c]">{format(date, 'MMM d, yyyy')}</span>}</dt>
          <dd className="shrink-0 font-serif text-[clamp(1rem,5vw,1.5rem)]">{value ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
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

function Heading({ recap = false }: { recap?: boolean }) {
  return (
    <div className="pr-10">
      <DialogTitle className="text-lg font-semibold tracking-tight">{recap ? 'My year at the pump' : 'Milk Pump Wrapped'}</DialogTitle>
      <DialogDescription className="mt-1 text-sm text-[#795d6c]">{recap && 'Milk Pump Wrapped · '}{new Date() < yearEnd ? '2026 so far' : recap ? '2026' : 'Your 2026 in review'}</DialogDescription>
    </div>
  );
}

function Story({ summary }: { summary: Summary }) {
  const [step, setStep] = useState(0);
  const { firstDay, days, count, totalMl, monthlyMl, minutes } = summary;
  const hours = Math.floor(minutes / 60);
  const duration = (hours > 0 ? hours + ' hr ' : '') + minutes % 60 + ' min';
  const fullDays = Math.floor(hours / 24);
  const timeNote = fullDays
    ? `${minutes % 1440 ? 'Over ' : ''}${fullDays} full ${fullDays === 1 ? 'day' : 'days'}, just for pumping.`
    : 'That’s just the pumping.';
  const metric = 'w-full font-serif text-[clamp(2rem,12vw,4rem)] leading-tight tracking-tight';
  const slide = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key === 'ArrowLeft') setStep(current => Math.max(0, current - 1));
      if (event.key === 'ArrowRight') setStep(current => Math.min(slideCount - 1, current + 1));
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      <div className="relative flex grow">
        <div ref={slide} className="mx-auto flex w-full max-w-lg flex-col gap-4 px-[clamp(1.25rem,6vw,2rem)] py-5 font-[Arial,sans-serif] [@media(max-height:640px)]:gap-1.5 [@media(max-height:640px)]:py-3">
          <Heading recap={step === slideCount - 1} />
          <div className="flex gap-2" aria-hidden>
            {Array.from({ length: slideCount }, (_, i) => <div key={i} className={`h-[3px] flex-1 rounded-full ${i <= step ? 'bg-[#71344e]' : 'bg-[#e9dcd8]'}`} />)}
          </div>
          <div aria-live="polite" aria-atomic="true" className="flex grow min-w-0 flex-col items-center justify-center gap-4 [@media(max-height:640px)]:gap-2 text-center text-lg [overflow-wrap:anywhere]">
            <span className="sr-only">Step {step + 1} of {slideCount}</span>
            {step === 0 && <>
              <img className="mb-3 h-[clamp(8rem,31dvh,17rem)] [@media(max-height:640px)]:h-[26dvh] object-contain" src="/wrapped-baby.webp" alt="" />
              <p className="w-full">You made time to pump on</p>
              <h3 className={metric}>{days} {days === 1 ? 'day' : 'days'}</h3>
              {firstDay && (
                <p className="w-full max-w-80 text-balance">
                  {days === 1
                    ? `You logged ${count.toLocaleString()} ${count === 1 ? 'session' : 'sessions'} on ${format(firstDay, 'MMMM d')}.`
                    : `${count.toLocaleString()} sessions since ${format(firstDay, 'MMMM d')}.`}
                </p>
              )}
            </>}
            {step === 1 && <>
              <PumpedVolume ml={totalMl} />
              <GallonIllustration ml={totalMl} />
              <MonthlyChart values={monthlyMl} />
            </>}
            {step === 2 && <Highlights summary={summary} />}
            {step === 3 && <>
              <img className="mb-3 h-[clamp(8rem,31dvh,17rem)] [@media(max-height:640px)]:h-[26dvh] object-contain" src="/wrapped-bottle.webp" alt="" />
              <p className="w-full">The time behind every drop</p>
              <h3 className={metric}>{duration}</h3>
              <p className="w-full max-w-80 text-balance">{timeNote} Who’s counting the washing up?</p>
            </>}
            {step === 4 && <>
              <PumpedVolume ml={totalMl} compact />
              <dl className="grid w-full grid-cols-[1fr_1fr_1.6fr] divide-x divide-[#dfcfc9] border-y border-[#dfcfc9] py-2 [@media(max-height:640px)]:py-1 text-xs text-[#795d6c] [&_dd]:font-serif [&_dd]:text-[clamp(1rem,5vw,1.5rem)] [&_dd]:text-[#482339]">
                <div><dt>Days</dt><dd>{days}</dd></div>
                <div><dt>Sessions</dt><dd>{count.toLocaleString()}</dd></div>
                <div><dt>Time pumping</dt><dd>{duration}</dd></div>
              </dl>
              <MonthlyChart values={monthlyMl} compact />
              <Highlights summary={summary} compact />
            </>}
          </div>
        </div>
        <button type="button" aria-label="Previous slide" disabled={step === 0}
          className="absolute inset-y-0 left-0 w-1/2 cursor-pointer disabled:cursor-default focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-purple-600"
          onClick={() => setStep(step - 1)} />
        <button type="button" aria-label="Next slide" disabled={step === slideCount - 1}
          className="absolute inset-y-0 right-0 w-1/2 cursor-pointer disabled:cursor-default focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-purple-600"
          onClick={() => setStep(step + 1)} />
      </div>
      <ShareWrappedSlide isRecap={step === slideCount - 1} key={step} slide={slide} step={step} summary={summary} />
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
          <p role="status">{result ? 'No 2026 sessions yet. Save your first one to start your recap.' : 'Putting your year together…'}</p>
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
