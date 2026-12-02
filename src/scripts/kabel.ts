/**
 * Kabel im Hero der Startseite (src/views/Home.astro, Gestaltung in src/styles/kabel.css).
 *
 * Fünf Adern in den Farben der Hausinstallation: Braun, Schwarz, Grau, Blau und Grün-Gelb.
 * - Ab 1000 px, wenn alle fünf Kacheln in einer Reihe stehen: Das Bündel kommt rechts von oben
 *   herunter, biegt sauber im rechten Winkel ab (die Bögen liegen ineinander wie bei verlegten
 *   Leitungen), läuft mit Schellen über den Kacheln entlang, und jede Ader endet mit blankem
 *   Kupfer in einer Klemme auf ihrer Kachel. Strompulse laufen von oben bis in die Klemme, dort
 *   blinkt die Leuchte. Beim Überfahren oder Fokussieren einer Kachel leuchtet ihre Ader.
 * - Schmaler: die fünf Adern als Kabelkanal quer über den Hero, über den Kacheln.
 *
 * Gezeichnet wird aus den echten Positionen der Kacheln (ResizeObserver), deshalb im Skript.
 * Ohne JavaScript gibt es keine Kabel; der Hero ist trotzdem vollständig. Bei reduzierter
 * Bewegung liegen die Kabel still da, ohne Pulse. Außerhalb des Bildes halten die Pulse an.
 */
const NS = 'http://www.w3.org/2000/svg';

interface Ader {
  farbe: string;
  streifen?: string;
}
/** Reihenfolge = Reihenfolge der Kacheln (Neubau, Licht, Photovoltaik, Sicherheit, Hausgeräte) */
const ADERN: Ader[] = [
  { farbe: '#8b5632' },
  { farbe: '#343a44' },
  { farbe: '#9ba3ad' },
  { farbe: '#3c80e2' },
  { farbe: '#2f9d4e', streifen: '#f3cb14' },
];

interface Box {
  x: number;
  y: number;
  w: number;
  cx: number;
}
interface Plan {
  /** Pfad je Ader */
  pfade: string[];
  /** Breite einer Ader */
  w: number;
  /** Klemmen auf den Kacheln (nur im breiten Bild) */
  klemmen: { x: number; y: number }[];
  /** Schellen als Rechtecke */
  schellen: { x: number; y: number; w: number; h: number }[];
  /** Länge des Pulses */
  puls: number;
}

function knoten<K extends keyof SVGElementTagNameMap>(name: K, attr: Record<string, string | number>, eltern?: Element) {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attr)) e.setAttribute(k, String(v));
  eltern?.appendChild(e);
  return e;
}

/** Breites Bild: Bündel von oben über der fünften Kachel, Verteilung auf die Kacheln */
function verteilt(boxen: Box[]): Plan {
  const g = 14;
  const w = 10;
  const oben = Math.min(...boxen.map((b) => b.y));
  const x5 = boxen[4].cx;
  const X = [0, 1, 2, 3, 4].map((i) => x5 - (4 - i) * g);
  const yBus = oben - 40;
  const Y = [0, 1, 2, 3].map((j) => yBus - (3 - j) * g);
  const R = 3 * g + 26;
  const rd = 18;
  const ende = oben - 13;
  const pfade = [0, 1, 2, 3].map((j) => {
    const r = R - (3 - j) * g;
    const tx = boxen[j].cx;
    return `M${X[j]},-24 V${Y[j] - r} A${r},${r} 0 0 1 ${X[j] - r},${Y[j]} H${tx + rd} A${rd},${rd} 0 0 0 ${tx},${Y[j] + rd} V${ende}`;
  });
  pfade.push(`M${X[4]},-24 V${ende}`);

  const schellen: Plan['schellen'] = [];
  // am senkrechten Bündel: eine Schelle oben, eine zweite, wenn Platz ist
  const links = X[0] - w / 2 - 5;
  const breite = X[4] - X[0] + w + 10;
  const bogenAnfang = Y[0] - (R - 3 * g);
  schellen.push({ x: links, y: 22, w: breite, h: 11 });
  if (bogenAnfang - 22 > 150) schellen.push({ x: links, y: Math.round((22 + bogenAnfang) / 2), w: breite, h: 11 });
  // über den Kacheln: zwischen zwei Kacheln eine Schelle über die Adern, die dort noch liegen
  for (let j = 0; j < 4; j++) {
    const x = (boxen[j].cx + boxen[j + 1].cx) / 2;
    schellen.push({ x: x - 5.5, y: Y[0] - w / 2 - 5, w: 11, h: Y[j] - Y[0] + w + 10 });
  }
  return { pfade, w, klemmen: boxen.map((b) => ({ x: b.cx, y: oben })), schellen, puls: 46 };
}

/** Schmales Bild: Kabelkanal quer über den Hero, über den Kacheln */
function kanal(boxen: Box[], W: number): Plan {
  const g = W < 480 ? 8 : 9;
  const w = W < 480 ? 5 : 6;
  const oben = Math.min(...boxen.map((b) => b.y));
  const y0 = oben - (W < 480 ? 24 : 30) - 4 * g;
  const pfade = ADERN.map((_, i) => `M${W + 24},${y0 + i * g} H-24`);
  const schellen: Plan['schellen'] = [];
  const abstand = W < 600 ? 120 : 160;
  for (let x = abstand / 2; x < W; x += abstand) schellen.push({ x: x - 5, y: y0 - w / 2 - 4, w: 10, h: 4 * g + w + 8 });
  return { pfade, w, klemmen: [], schellen, puls: 30 };
}

function zeichnen(svg: SVGSVGElement, hero: HTMLElement, kacheln: HTMLElement[], ruhig: boolean, erstes: boolean): Animation[] {
  const h = hero.getBoundingClientRect();
  const W = Math.round(h.width);
  const H = Math.round(h.height);
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('width', String(W));
  svg.setAttribute('height', String(H));
  svg.replaceChildren();

  const boxen: Box[] = kacheln.map((k) => {
    const b = k.getBoundingClientRect();
    return { x: b.left - h.left, y: b.top - h.top, w: b.width, cx: Math.round(b.left - h.left + b.width / 2) };
  });
  const eineReihe = boxen.every((b) => Math.abs(b.y - boxen[0].y) < 2);
  const plan = W >= 1000 && eineReihe ? verteilt(boxen) : kanal(boxen, W);
  const { w } = plan;
  svg.dataset.art = plan.klemmen.length ? 'verteilt' : 'kanal';

  const defs = knoten('defs', {}, svg);
  const kupfer = knoten('linearGradient', { id: 'kabel-kupfer', x1: 0, x2: 1, y1: 0, y2: 0 }, defs);
  knoten('stop', { offset: 0, 'stop-color': '#a8622a' }, kupfer);
  knoten('stop', { offset: 0.45, 'stop-color': '#f0b27a' }, kupfer);
  knoten('stop', { offset: 1, 'stop-color': '#9b5522' }, kupfer);

  const schatten = knoten('g', { class: 'kabel__schatten' }, svg);
  const adern = plan.pfade.map((d, i) => {
    const a = ADERN[i];
    knoten('path', { d, 'stroke-width': w + 2, transform: 'translate(2 3)' }, schatten);
    const gruppe = knoten('g', { class: 'ader', 'data-ader': i }, svg);
    knoten('path', { d, class: 'ader__glimm', 'stroke-width': w + 12 }, gruppe);
    const mantel = knoten('path', { d, class: 'ader__mantel', stroke: a.farbe, 'stroke-width': w }, gruppe);
    if (a.streifen) knoten('path', { d, class: 'ader__streifen', stroke: a.streifen, 'stroke-width': w, 'stroke-dasharray': `${w} ${w}` }, gruppe);
    knoten('path', { d, class: 'ader__glanz', 'stroke-width': Math.max(1.5, w * 0.3), transform: `translate(${-w * 0.2} ${-w * 0.2})` }, gruppe);
    // Pulse nur, wenn sie auch laufen (bei reduzierter Bewegung wären sie gelbe Striche über der Ader)
    const pulse = ruhig
      ? []
      : [
          knoten('path', { d, class: 'ader__puls-schein', 'stroke-width': w + 6 }, gruppe),
          knoten('path', { d, class: 'ader__puls', 'stroke-width': Math.max(2, w * 0.38) }, gruppe),
        ];
    return { gruppe, mantel, pulse, laenge: mantel.getTotalLength() };
  });

  const schellen = knoten('g', { class: 'kabel__schellen' }, svg);
  for (const s of plan.schellen) {
    knoten('rect', { x: s.x, y: s.y, width: s.w, height: s.h, rx: 3 }, schellen);
    const quer = s.w > s.h;
    const n1 = quer ? { cx: s.x + 4, cy: s.y + s.h / 2 } : { cx: s.x + s.w / 2, cy: s.y + 4 };
    const n2 = quer ? { cx: s.x + s.w - 4, cy: s.y + s.h / 2 } : { cx: s.x + s.w / 2, cy: s.y + s.h - 4 };
    knoten('circle', { ...n1, r: 1.6, class: 'schelle__nagel' }, schellen);
    knoten('circle', { ...n2, r: 1.6, class: 'schelle__nagel' }, schellen);
  }

  const leuchten: SVGElement[] = [];
  if (plan.klemmen.length) {
    const klemmen = knoten('g', { class: 'kabel__klemmen' }, svg);
    plan.klemmen.forEach((k, i) => {
      const g = knoten('g', { class: 'klemme', 'data-ader': i }, klemmen);
      knoten('rect', { x: k.x - w * 0.28, y: k.y - 13, width: w * 0.56, height: 11, rx: 1, fill: 'url(#kabel-kupfer)' }, g);
      knoten('rect', { x: k.x - 16, y: k.y - 7, width: 32, height: 15, rx: 3, class: 'klemme__koerper' }, g);
      knoten('circle', { cx: k.x - 3, cy: k.y + 0.5, r: 4.3, class: 'klemme__schraube' }, g);
      knoten('path', { d: `M${k.x - 5.6},${k.y + 2.6} L${k.x - 0.4},${k.y - 1.6}`, class: 'klemme__schlitz' }, g);
      knoten('circle', { cx: k.x + 9, cy: k.y + 0.5, r: 2.2, class: 'klemme__led' }, g);
      knoten('circle', { cx: k.x + 9, cy: k.y + 0.5, r: 2.2, class: 'klemme__an' }, g);
      if (!ruhig) leuchten.push(knoten('circle', { cx: k.x + 9, cy: k.y + 0.5, r: 2.2, class: 'klemme__blink' }, g));
    });
  }

  const anim: Animation[] = [];
  const zeichnenLassen = erstes && !ruhig;
  if (zeichnenLassen) {
    // Kabel werden verlegt: jede Ader zieht sich von oben bis in ihre Klemme
    adern.forEach((a, i) => {
      for (const p of [...a.gruppe.querySelectorAll('.ader__mantel, .ader__glanz'), schatten.children[i]]) {
        p.setAttribute('stroke-dasharray', `${a.laenge} ${a.laenge}`);
        anim.push(
          p.animate([{ strokeDashoffset: `${a.laenge}px` }, { strokeDashoffset: '0px' }], {
            duration: 1300,
            delay: 120 + i * 110,
            easing: 'cubic-bezier(.3,.7,.2,1)',
            fill: 'backwards',
          }),
        );
      }
      const streifen = a.gruppe.querySelector('.ader__streifen');
      if (streifen) anim.push(streifen.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 1300 + i * 110, fill: 'backwards' }));
    });
    const klemmen = svg.querySelector('.kabel__klemmen');
    if (klemmen) anim.push(klemmen.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 1250, fill: 'backwards' }));
  }
  if (ruhig) return anim;

  // Strompulse: gleiche Geschwindigkeit für alle Adern, ein gemeinsamer Takt
  const tempo = 0.55; // px pro ms
  const takt = Math.max(...adern.map((a) => a.laenge)) / tempo + 2400;
  const start = zeichnenLassen ? 1700 : 300;
  adern.forEach((a, i) => {
    const lauf = a.laenge / tempo / takt;
    const verzug = start + i * 280;
    for (const p of a.pulse) {
      p.setAttribute('stroke-dasharray', `${plan.puls} ${a.laenge + plan.puls}`);
      anim.push(
        p.animate(
          [
            { strokeDashoffset: `${plan.puls}px`, offset: 0 },
            { strokeDashoffset: `${-a.laenge}px`, offset: lauf },
            { strokeDashoffset: `${-a.laenge}px`, offset: 1 },
          ],
          { duration: takt, delay: verzug, iterations: Infinity, easing: 'linear', fill: 'backwards' },
        ),
      );
    }
    const led = leuchten[i];
    if (led) {
      anim.push(
        led.animate(
          [
            { opacity: 0, offset: 0 },
            { opacity: 0, offset: Math.max(0, lauf - 0.01) },
            { opacity: 1, offset: Math.min(0.98, lauf + 0.01) },
            { opacity: 0, offset: Math.min(0.99, lauf + 0.16) },
            { opacity: 0, offset: 1 },
          ],
          { duration: takt, delay: verzug, iterations: Infinity },
        ),
      );
    }
  });
  return anim;
}

export function initKabel(): void {
  const hero = document.querySelector<HTMLElement>('[data-kabel]');
  if (!hero || !('ResizeObserver' in window) || !SVGElement.prototype.animate) return;
  const kacheln = [...hero.querySelectorAll<HTMLElement>('.kachel')];
  if (kacheln.length !== ADERN.length) return;

  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const svg = knoten('svg', { class: 'kabel', 'aria-hidden': 'true', focusable: 'false' });
  hero.prepend(svg);
  hero.classList.add('hat-kabel');

  let animationen: Animation[] = [];
  let sichtbar = true;
  let erstes = true;
  let geplant = 0;
  let zuletzt = '';

  const neu = () => {
    cancelAnimationFrame(geplant);
    geplant = requestAnimationFrame(() => {
      const h = hero.getBoundingClientRect();
      const schluessel = [h.width, h.height, ...kacheln.map((k) => `${k.offsetLeft},${k.offsetTop},${k.offsetWidth}`)].join('|');
      if (schluessel === zuletzt) return;
      zuletzt = schluessel;
      for (const a of animationen) a.cancel();
      animationen = zeichnen(svg, hero, kacheln, ruhig, erstes);
      erstes = false;
      if (!sichtbar) for (const a of animationen) a.pause();
    });
  };

  // Erst zeichnen, wenn die Schriften da sind (sonst verschiebt sich die Überschrift danach noch,
  // und das Verlegen der Kabel finge zweimal an)
  let bereit = false;
  const los = () => {
    if (bereit) return;
    bereit = true;
    neu();
  };
  (document.fonts?.ready ?? Promise.resolve()).then(los);
  setTimeout(los, 1500);
  new ResizeObserver(() => bereit && neu()).observe(hero);
  new IntersectionObserver(([e]) => {
    sichtbar = e.isIntersecting;
    for (const a of animationen) {
      if (a.playState === 'finished') continue;
      if (sichtbar) a.play();
      else a.pause();
    }
  }).observe(hero);

  // Kachel überfahren oder fokussiert: ihre Ader und ihre Klemme leuchten
  kacheln.forEach((k, i) => {
    const schalten = (an: boolean) => {
      for (const el of svg.querySelectorAll(`[data-ader="${i}"]`)) el.classList.toggle('ist-an', an);
    };
    k.addEventListener('pointerenter', () => schalten(true));
    k.addEventListener('pointerleave', () => schalten(false));
    k.addEventListener('focusin', () => schalten(true));
    k.addEventListener('focusout', () => schalten(false));
  });
}
