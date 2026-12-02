/**
 * Projekt-Check (src/components/ProjektCheck.astro): aus dem GET-Formular mit drei Fragen wird ein
 * Ablauf mit einer Frage nach der anderen, mit Fortschrittsbalken und den schon gewählten Antworten
 * darüber.
 * - Mit Maus oder Finger geht es nach der Auswahl von selbst weiter; mit der Tastatur (Pfeiltasten
 *   wählen in einer Gruppe nur aus) über „Weiter“ oder Enter.
 * - Bei Hausgeräten entfällt die Frage nach dem Gebäude (wie im Anfrageformular); sie wird dann
 *   auch nicht mitgeschickt.
 * - Am Ende: Auswahl, Liste „Das hilft uns für das Angebot“ und der Knopf zur Anfrage. Der Knopf
 *   schickt das Formular ab (GET), die Kontaktseite füllt die Felder aus der Adresse vor.
 * Bewusst ohne Import aus src/i18n (das würde alle Übersetzungen in das Skript packen); die Texte
 * kommen über data-Attribute aus dem Markup.
 */
export function initProjektCheck() {
  for (const form of document.querySelectorAll<HTMLFormElement>('[data-check]')) einrichten(form);
}

function einrichten(form: HTMLFormElement) {
  const fragen = [...form.querySelectorAll<HTMLFieldSetElement>('[data-frage]')];
  const ergebnis = form.querySelector<HTMLElement>('[data-check-ergebnis]')!;
  const auswahl = form.querySelector<HTMLUListElement>('[data-check-auswahl]')!;
  const liste = form.querySelector<HTMLUListElement>('[data-check-liste]')!;
  const stand = form.querySelector<HTMLElement>('[data-check-stand]')!;
  const punkte = form.querySelector<HTMLOListElement>('[data-check-punkte]');
  const spur = form.querySelector<HTMLUListElement>('[data-check-spur]');
  const zurueck = form.querySelector<HTMLButtonElement>('[data-check-zurueck]')!;
  const neu = form.querySelector<HTMLButtonElement>('[data-check-neu]')!;
  const weiter = form.querySelector<HTMLButtonElement>('[data-check-weiter]')!;
  const senden = form.querySelector<HTMLButtonElement>('[data-check-senden]')!;
  const listen = JSON.parse(form.dataset.listen ?? '{}') as Record<string, string[]>;
  const text = (vorlage: string, werte: Record<string, string | number>) =>
    vorlage.replace(/\{(\w+)\}/g, (m, k) => (k in werte ? String(werte[k]) : m));

  form.classList.add('ist-js');
  const gewaehlt = (name: string) => form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`);
  const aktiv = () => fragen.filter((q) => !(q.dataset.frage === 'gebaeude' && gewaehlt('anliegen')?.value === 'hausgeraet'));
  const antwort = (name: string) => gewaehlt(name)?.closest('label')?.querySelector('.check__text')?.textContent?.trim() ?? '';
  const eintrag = (inhalt: string, klasse = '') => {
    const li = document.createElement('li');
    li.textContent = inhalt;
    if (klasse) li.className = klasse;
    return li;
  };

  let schritt = 0;
  let zeiger = false;

  function zeigen(fokus: boolean) {
    const q = aktiv();
    const fertig = schritt >= q.length;
    for (const f of fragen) {
      f.hidden = fertig || f !== q[schritt];
      // übersprungene Frage nicht mitschicken
      f.disabled = !q.includes(f);
    }
    ergebnis.hidden = !fertig;
    zurueck.hidden = schritt === 0 || fertig;
    neu.hidden = !fertig;
    senden.hidden = !fertig;
    weiter.hidden = fertig;
    weiter.disabled = !fertig && !gewaehlt(q[schritt]?.dataset.frage ?? '');
    stand.textContent = fertig ? (form.dataset.fertig ?? '') : text(form.dataset.schritt ?? '', { n: schritt + 1, gesamt: q.length });
    form.dataset.stand = fertig ? 'fertig' : String(schritt);
    // Fortschritt: ein Balken je Frage (bei Hausgeräten zwei), erledigte in Nachtblau, die aktuelle gelb
    punkte?.replaceChildren(...q.map((_, i) => eintrag('', i < schritt ? 'ist-fertig' : i === schritt ? 'ist-jetzt' : '')));
    // Die schon gewählten Antworten stehen über der aktuellen Frage
    spur?.replaceChildren(...(fertig ? [] : q.slice(0, schritt).map((f) => eintrag(antwort(f.dataset.frage!)))));

    if (fertig) {
      auswahl.replaceChildren(...q.map((f) => eintrag(antwort(f.dataset.frage!))));
      liste.replaceChildren(...(listen[gewaehlt('anliegen')?.value ?? ''] ?? []).map((p) => eintrag(p)));
      if (fokus) ergebnis.focus();
    } else if (fokus) {
      (q[schritt].querySelector<HTMLInputElement>('input:checked') ?? q[schritt].querySelector<HTMLInputElement>('input'))?.focus();
    }
  }

  function vor() {
    const q = aktiv();
    if (schritt < q.length && !gewaehlt(q[schritt].dataset.frage!)) return;
    schritt = Math.min(schritt + 1, q.length);
    zeigen(true);
  }

  form.addEventListener('pointerdown', () => (zeiger = true));
  form.addEventListener('keydown', () => (zeiger = false));
  form.addEventListener('change', (e) => {
    const f = (e.target as HTMLElement).closest<HTMLFieldSetElement>('[data-frage]');
    if (!f) return;
    weiter.disabled = false;
    if (zeiger && f === aktiv()[schritt]) setTimeout(vor, 260);
  });
  weiter.addEventListener('click', vor);
  zurueck.addEventListener('click', () => {
    schritt = Math.max(0, schritt - 1);
    zeigen(true);
  });
  neu.addEventListener('click', () => {
    form.reset();
    schritt = 0;
    zeigen(true);
  });
  // Enter in einer Frage: weiter statt gleich abschicken
  form.addEventListener('submit', (e) => {
    if (schritt < aktiv().length) {
      e.preventDefault();
      vor();
    }
  });

  zeigen(false);
}
