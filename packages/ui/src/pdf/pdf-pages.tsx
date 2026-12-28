import { useSharedMessages } from '@ismou-workspace/translations/react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import * as React from 'react';
import { Notice } from '../feedback/notice.tsx';
import { Skeleton } from '../feedback/skeleton.tsx';
import { cn } from '../lib/cn.ts';

export interface PdfPagesProps {
  /** The URL of the file, or its bytes. */
  source: string | Uint8Array;
  className?: string;
}

async function open(source: string | Uint8Array) {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
  ).href;
  // The bytes go to the worker: a copy keeps the caller's.
  return pdfjs.getDocument(typeof source === 'string' ? { url: source } : { data: source.slice() });
}

type State = { pdf: PDFDocumentProxy } | 'loading' | 'failed';

/** The pages of a PDF, one under the other, each drawn as it comes near. */
export function PdfPages({ source, className }: PdfPagesProps) {
  const t = useSharedMessages().ui.pdfPages;
  const shared = useSharedMessages().common;
  const [state, setState] = React.useState<State>('loading');
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    let gone = false;
    const task = open(source);
    setState('loading');
    task
      .then((loading) => loading.promise)
      .then(
        (pdf) => gone || setState({ pdf }),
        () => gone || setState('failed'),
      );
    return () => {
      gone = true;
      task.then(
        (loading) => loading.destroy(),
        () => {},
      );
    };
  }, [source, attempt]);

  const width = cn('mx-auto w-full max-w-170', className);
  if (state === 'failed') {
    return (
      <Notice
        tone="danger"
        title={t.failed}
        action={{ label: shared.retry, onAct: () => setAttempt(attempt + 1) }}
        className={width}
      />
    );
  }
  if (state === 'loading') {
    return (
      <div role="status" aria-label={shared.loading} className={width}>
        <Skeleton className="aspect-[210/297] rounded-box" />
      </div>
    );
  }
  return (
    <div className={cn('grid gap-4', width)}>
      {Array.from({ length: state.pdf.numPages }, (_, index) => (
        <Page key={index} pdf={state.pdf} number={index + 1} />
      ))}
    </div>
  );
}

function Page({ pdf, number }: { pdf: PDFDocumentProxy; number: number }) {
  const t = useSharedMessages().ui.pdfPages;
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const [near, setNear] = React.useState(false);
  // A4 until the page is read.
  const [ratio, setRatio] = React.useState(210 / 297);

  React.useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => entry?.isIntersecting && setNear(true), {
      rootMargin: '100%',
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    const element = canvas.current;
    if (!near || !element) return;
    let task: { cancel: () => void } | undefined;
    let gone = false;
    pdf.getPage(number).then((page) => {
      if (gone) return;
      const natural = page.getViewport({ scale: 1 });
      setRatio(natural.width / natural.height);
      // As sharp as the screen, at the width it is shown.
      const scale = (element.clientWidth * window.devicePixelRatio) / natural.width;
      const viewport = page.getViewport({ scale });
      element.width = viewport.width;
      element.height = viewport.height;
      const render = page.render({ canvas: element, viewport });
      task = render;
      // Cancelled when the page is left.
      render.promise.catch(() => {});
    });
    return () => {
      gone = true;
      task?.cancel();
    };
  }, [near, pdf, number]);

  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={t.page(number, pdf.numPages)}
      data-surface
      style={{ aspectRatio: ratio }}
      className="block w-full rounded-box bg-white shadow-paper"
    />
  );
}
