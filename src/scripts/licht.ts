/**
 * Lichtschalter: Abendmodus für die ganze Seite (html[data-licht='an']).
 * - Zustand in localStorage ('biesen-licht'), schon vor dem ersten Bild gesetzt (Inline-Skript in
 *   src/layouts/Base.astro), hier nur Schalter, Statusleistenfarbe und Wechsel.
 * - Wechsel als View Transition: das Abendlicht breitet sich kreisförmig vom Schalter aus. Ohne
 *   View Transitions gleiten nur die Farben; bei „Bewegung reduzieren“ wechselt es sofort.
 * - Andere offene Tabs ziehen mit (storage-Ereignis).
 */
const KEY = 'biesen-licht';
const FARBE = { an: '#091321', aus: '#ffffff' };

export function initLicht() {
  const root = document.documentElement;
  const knoepfe = [...document.querySelectorAll<HTMLButtonElement>('[data-lichtschalter]')];
  if (!knoepfe.length) return;
  const meta = document.querySelector('meta[data-theme-farbe]');

  const istAn = () => root.dataset.licht === 'an';
  const zeigen = () => {
    for (const b of knoepfe) b.setAttribute('aria-pressed', String(istAn()));
  };

  function setzen(an: boolean, merken = true) {
    if (an) root.dataset.licht = 'an';
    else delete root.dataset.licht;
    meta?.setAttribute('content', an ? FARBE.an : FARBE.aus);
    if (merken) {
      try {
        localStorage.setItem(KEY, an ? 'an' : 'aus');
      } catch {
        /* privat oder gesperrt: dann nur für diese Seite */
      }
    }
    zeigen();
  }

  zeigen();

  for (const b of knoepfe) {
    b.addEventListener('click', () => {
      const an = !istAn();
      b.classList.remove('schalter--klick');
      void b.offsetWidth;
      b.classList.add('schalter--klick');

      const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (ruhig) {
        setzen(an);
        return;
      }
      const r = b.querySelector('.schalter__platte')!.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      if ('startViewTransition' in document) {
        const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        const vt = document.startViewTransition(() => setzen(an));
        vt.ready
          .then(() => {
            root.animate(
              { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
              { duration: 950, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', pseudoElement: '::view-transition-new(root)' },
            );
          })
          .catch(() => {});
      } else {
        root.classList.add('licht-wechsel');
        setzen(an);
        setTimeout(() => root.classList.remove('licht-wechsel'), 900);
      }
    });
  }

  addEventListener('storage', (e) => {
    if (e.key === KEY) setzen(e.newValue === 'an', false);
  });
}
