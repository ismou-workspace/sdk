import {
  auditContrast,
  auditInk,
  auditRadii,
  auditTargets,
  auditTextSize,
  type Fault,
} from '@ismou-workspace/ui/testing';
import type { ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import '../src/styles.css';

const AUDITS = [auditRadii, auditContrast, auditTextSize, auditTargets, auditInk];

/** Lays a page out in the window, font and styles in, and asks the five audits. */
export async function measure(page: ReactNode): Promise<Fault[]> {
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  flushSync(() => root.render(page));
  await document.fonts.ready;
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  // What opens in a portal lands beside the host: the whole body is measured.
  const faults = AUDITS.flatMap((audit) => audit(document.body));
  flushSync(() => root.unmount());
  host.remove();
  return faults;
}
