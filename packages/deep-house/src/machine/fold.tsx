// **The left panel's sections fold into their headers** (round machine-midi, his word 11-14: *"make left side panel
// sections collapsible into headers, to accommodate space for MIDI section"*).
//
// Each section's header is its own key: a press folds the section into it, a press again opens it. What is folded is
// this viewer's, kept in this browser (one key, a table by section), and a browser that keeps nothing opens every
// section but the ones folded by default (MIDI). The header keeps its words and its place; only a mark at its right
// end says which way it stands, a line drawn, no motion (the ring is never interrupted). A finger's size on a phone.

import { useState } from 'react';
import type { ReactNode } from 'react';

/** Where this browser keeps which sections are folded. */
export const FOLD_KEY = 'deep-house.machine.folds';

/** The sections folded for a viewer who has not chosen. */
const FOLDED_FIRST: ReadonlySet<string> = new Set(['midi']);

function table(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(FOLD_KEY);
    const t = raw ? JSON.parse(raw) as unknown : null;
    if (!t || typeof t !== 'object' || Array.isArray(t)) return {};
    return Object.fromEntries(Object.entries(t as Record<string, unknown>).filter(([, v]) => typeof v === 'boolean')) as Record<string, boolean>;
  } catch (e) { return {}; }
}

/** Whether a section is open for this viewer. */
export function foldOpen(name: string): boolean {
  const t = table();
  return name in t ? t[name] : !FOLDED_FIRST.has(name);
}

/** Keep a section open or folded. */
export function keepFold(name: string, open: boolean): void {
  try { localStorage.setItem(FOLD_KEY, JSON.stringify({ ...table(), [name]: open })); } catch (e) { /* nothing kept */ }
}

/** The header's mark: a small chevron, down when open, right when folded. */
function Mark({ open }: { open: boolean }) {
  return (
    <svg className="fold-mark" width={10} height={10} viewBox="0 0 10 10" aria-hidden="true">
      <path d={open ? 'M2 3.5 L5 6.5 L8 3.5' : 'M3.5 2 L6.5 5 L3.5 8'} fill="none" stroke="currentColor" strokeWidth={1.1} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * A section of the left panel that folds into its header.
 *
 * @param name the section's word, which is its header's and its key in the store
 * @param className the section's own class (its look and its place in the column)
 * @param after what stands in the header after the title, at its right (a key of the section's own)
 */
export function Fold({ name, title, className, label, children, after, region }: {
  name: string; title?: ReactNode; className: string; label?: string; children: ReactNode; after?: ReactNode; region?: boolean;
}) {
  const [open, setOpen] = useState(() => foldOpen(name));
  const flip = () => { setOpen(!open); keepFold(name, !open); };
  return (
    <section className={`${className} fold${open ? '' : ' folded'}`} data-fold={name} aria-label={label ?? name} role={region ? 'region' : undefined}>
      <h2 className="fold-head">
        <button type="button" className="fold-key" aria-expanded={open} onClick={flip} title={open ? `Fold ${label ?? name}` : `Open ${label ?? name}`}>
          <span className="fold-title">{title ?? name}</span>
          <Mark open={open} />
        </button>
        {after}
      </h2>
      {open ? children : null}
    </section>
  );
}

/**
 * The same fold for a block the private tier builds without React (CAPTURE, LAB): the header's words go into a key,
 * and the rest of the block is hidden while it is folded.
 */
export function foldBlock(block: HTMLElement, title: HTMLElement, name: string): void {
  const doc = block.ownerDocument;
  let open = foldOpen(name);
  const key = doc.createElement('button');
  key.type = 'button';
  key.className = 'fold-key';
  const words = doc.createElement('span');
  words.className = 'fold-title';
  words.textContent = title.textContent;
  title.textContent = '';
  title.classList.add('fold-head');
  key.append(words);
  const mark = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  mark.setAttribute('class', 'fold-mark');
  mark.setAttribute('width', '10'); mark.setAttribute('height', '10'); mark.setAttribute('viewBox', '0 0 10 10'); mark.setAttribute('aria-hidden', 'true');
  const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('fill', 'none'); path.setAttribute('stroke', 'currentColor'); path.setAttribute('stroke-width', '1.1');
  path.setAttribute('stroke-linecap', 'round'); path.setAttribute('stroke-linejoin', 'round');
  mark.append(path);
  key.append(mark);
  title.append(key);
  block.classList.add('fold');
  block.dataset.fold = name;
  const show = () => {
    key.setAttribute('aria-expanded', String(open));
    key.title = `${open ? 'Fold' : 'Open'} ${name}`;
    path.setAttribute('d', open ? 'M2 3.5 L5 6.5 L8 3.5' : 'M3.5 2 L6.5 5 L3.5 8');
    block.classList.toggle('folded', !open);
    for (const el of Array.from(block.children)) if (el !== title) (el as HTMLElement).hidden = !open;
  };
  key.addEventListener('click', () => { open = !open; keepFold(name, open); show(); });
  show();
}
