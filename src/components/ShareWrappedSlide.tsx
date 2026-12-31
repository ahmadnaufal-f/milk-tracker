import { toBlob } from 'html-to-image';
import { useEffect, useState, type RefObject } from 'react';
import { Share2 } from 'lucide-react';
import type { summarizeWrapped } from '@/lib/wrapped';
import { Button } from './ui/button';

type Props = {
  slide: RefObject<HTMLDivElement | null>;
  step: number;
  isRecap: boolean;
  summary: ReturnType<typeof summarizeWrapped>;
};

function download(file: File) {
  const link = document.createElement('a');
  link.download = file.name;
  link.href = URL.createObjectURL(file);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export default function ShareWrappedSlide({ slide, step, summary, isRecap }: Props) {
  const [image, setImage] = useState<File>();
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [status, setStatus] = useState<'idle' | 'downloaded' | 'error'>('idle');
  const [sharing, setSharing] = useState(false);

  // Prepare locally so the native share call runs directly in the tap gesture on iOS.
  useEffect(() => {
    let cancelled = false;
    setImage(undefined);
    setFailed(false);
    setStatus('idle');
    async function capture() {
      const node = slide.current;
      if (!node) return;
      await Promise.all(Array.from(node.querySelectorAll('img'), img => img.decode?.()));
      if (cancelled) return;
      const blob = await toBlob(node, {
        pixelRatio: 3,
        skipFonts: true,
        backgroundColor: getComputedStyle(node.closest('[role=dialog]') ?? node).backgroundColor,
      });
      if (!blob) throw new Error('Missing image');
      if (!cancelled) setImage(new File([blob], `milk-pump-wrapped-2026-${step + 1}.png`, { type: 'image/png' }));
    }
    capture().catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [slide, step, summary, attempt]);

  async function share() {
    if (failed) {
      setAttempt(attempt + 1);
      return;
    }
    if (!image || sharing) return;
    const data = { files: [image] };
    setStatus('idle');
    setSharing(true);
    try {
      if (navigator.share && navigator.canShare?.(data)) {
        await navigator.share(data);
      } else {
        download(image);
        setStatus('downloaded');
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setStatus('error');
    } finally {
      setSharing(false);
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-sm gap-3 px-6 text-center">
      <Button className="h-12 rounded-xl bg-[#482339] text-base font-semibold text-white hover:bg-[#61334d] [&_svg]:size-5"
        disabled={sharing || (!failed && !image)} onClick={share}>
        <Share2 /> {failed ? 'Try again' : isRecap ? 'Share my year' : 'Share'}
      </Button>
      <p role="status" className="text-sm text-[#795d6c]">
        {failed ? 'Couldn’t capture this slide.' :
          status === 'error' ? 'Sharing failed. Try again or save the image.' :
          status === 'downloaded' ? 'PNG downloaded to your device.' :
          isRecap ? 'Your whole year in one image' : step === 0 ? 'Tap the right side to keep going' : 'Tap left or right to change slides'}
      </p>
      {image && status === 'error' &&
        <Button variant="outline" onClick={() => download(image)}>Save image</Button>}
    </div>
  );
}
