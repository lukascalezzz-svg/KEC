type Attrs = Record<string, string | number | boolean | EventListener | undefined | null>;
type Child = Node | string | number | null | undefined | false;

type TagName<S extends string> = S extends `${infer T}.${string}` ? TagName<T> : S extends `${infer T}#${string}` ? T : S;
type ElFor<S extends string> = TagName<S> extends keyof HTMLElementTagNameMap ? HTMLElementTagNameMap[TagName<S>] : HTMLElement;

/** Mali hyperscript: h('div.card.gold', { onclick }, 'tekst', h('span')) — tip elementa se izvodi iz taga. */
export function h<S extends string>(tag: S, attrs?: Attrs | Child, ...children: Child[]): ElFor<S> {
  const [base, ...rest] = tag.split(/(?=[.#])/);
  const el = document.createElement(base || 'div') as ElFor<S>;
  for (const part of rest) {
    if (part.startsWith('.')) el.classList.add(...part.slice(1).split(/\s+/).filter(Boolean));
    else if (part.startsWith('#')) el.id = part.slice(1);
  }
  if (attrs && typeof attrs === 'object' && !(attrs instanceof Node)) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') {
        el.addEventListener(k.slice(2), v as EventListener);
      } else if (k === 'html') {
        el.innerHTML = String(v);
      } else if (k === 'class') {
        el.className += ' ' + String(v);
      } else if (v === true) {
        el.setAttribute(k, '');
      } else {
        el.setAttribute(k, String(v));
      }
    }
  } else if (attrs !== undefined) {
    children.unshift(attrs as Child);
  }
  append(el, children);
  return el;
}

export function append(el: Element, children: Child[]) {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

export function svg(markup: string): SVGSVGElement {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild as SVGSVGElement;
}

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export const reducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Brzina animacija: pri reduced-motion skraćujemo čekanja. */
export const wait = (ms: number) => sleep(reducedMotion() ? Math.min(ms, 80) : ms);

export function tween(
  duration: number,
  step: (t: number) => void,
  ease: (t: number) => number = (t) => t,
): Promise<void> {
  return new Promise((resolve) => {
    if (reducedMotion()) duration = Math.min(duration, 120);
    const start = performance.now();
    const frame = (now: number) => {
      // rAF vreme može biti malo pre `start` — negativno t daje NaN u pow()
      const t = Math.max(0, Math.min(1, (now - start) / duration));
      step(ease(t));
      if (t < 1) requestAnimationFrame(frame);
      else resolve();
    };
    requestAnimationFrame(frame);
  });
}

export const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);
