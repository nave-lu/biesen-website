/**
 * Open-Graph-Bild (1200 × 630) im Design vom Dezember 2026, für alle Seiten, solange kein
 * freigegebenes Fotopaar da ist (danach erzeugt der Build og/startseite.png aus dem Abendfoto).
 * Nachtblau mit dem Raster eines Elektroplans, rechts die fünf Adern aus dem Hero der Startseite
 * (Braun, Schwarz, Grau, Blau, Grün-Gelb, mit Schellen), links Logo, Name und Ort.
 * Nimmt die echte Seite als Vorlage, damit die Schriften genau wie auf der Website aussehen:
 *
 *   npm run build && npm run preview          (in einem zweiten Terminal)
 *   CHROME_PATH=… node scripts/assets/og-bild.mjs     (BASE_URL=… falls nicht localhost:4321)
 */
import sharp from 'sharp';
import puppeteer from 'puppeteer-core';
import { fileURLToPath } from 'node:url';

const pfad = (p) => fileURLToPath(new URL(`../../${p}`, import.meta.url));
const B = (process.env.BASE_URL || 'http://localhost:4321').replace(/\/+$/, '');

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--no-sandbox'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
await page.goto(`${B}/fr/`, { waitUntil: 'networkidle0' });
await page.evaluate(async () => {
  const logo = document.querySelector('.kopf__logo img').cloneNode(true);
  logo.removeAttribute('srcset');
  logo.removeAttribute('sizes');
  document.body.innerHTML = '';
  document.body.style.margin = '0';

  // Fünf Adern: von oben rechts herunter, im Bogen nach links, unter dem Text hinaus
  const farben = ['#8b5632', '#343a44', '#9ba3ad', '#3c80e2', '#2f9d4e'];
  const g = 18;
  const w = 13;
  const x0 = 930;
  const y0 = 550;
  const R = 4 * g + 40;
  const adern = farben
    .map((f, i) => {
      const x = x0 + i * g;
      const y = y0 + i * g - 4 * g;
      const r = R - (4 - i) * g;
      const d = `M${x},-20 V${y - r} A${r},${r} 0 0 1 ${x - r},${y} H-20`;
      const streifen = i === 4 ? `<path d="${d}" stroke="#f3cb14" stroke-width="${w}" stroke-dasharray="${w} ${w}"/>` : '';
      return `<path d="${d}" stroke="rgb(2 8 18 / .5)" stroke-width="${w + 2}" transform="translate(3 4)"/>
        <path d="${d}" stroke="${f}" stroke-width="${w}"/>${streifen}
        <path d="${d}" stroke="rgb(255 255 255 / .32)" stroke-width="${w * 0.3}" transform="translate(-2.6 -2.6)"/>`;
    })
    .join('');
  const schellen = [70, 250]
    .map((y) => `<rect x="${x0 - w / 2 - 6}" y="${y}" width="${4 * g + w + 12}" height="14" rx="3" fill="#e9eef4" stroke="#8d9aaa"/>`)
    .concat([560, 340, 120].map((x) => `<rect x="${x}" y="${y0 - 4 * g - w / 2 - 6}" width="14" height="${4 * g + w + 12}" rx="3" fill="#e9eef4" stroke="#8d9aaa"/>`))
    .join('');
  const pulse = `<path d="M${x0},120 V200" stroke="#fff8d4" stroke-width="5" stroke-linecap="round"/>
    <path d="M${x0},120 V200" stroke="rgb(255 210 63 / .38)" stroke-width="${w + 8}" stroke-linecap="round"/>
    <path d="M700,${y0 - g} H780" stroke="#fff8d4" stroke-width="5" stroke-linecap="round"/>
    <path d="M700,${y0 - g} H780" stroke="rgb(255 210 63 / .38)" stroke-width="${w + 8}" stroke-linecap="round"/>`;

  const og = document.createElement('div');
  og.style.cssText = `position:relative;width:1200px;height:630px;overflow:hidden;background-color:#0b1f3a;
    background-image:radial-gradient(900px 480px at 90% -10%, rgb(0 112 192 / .36), transparent 64%),linear-gradient(180deg,#0d2547 0%,#0b1f3a 55%,#071528 100%)`;
  og.innerHTML = `
    <div style="position:absolute;inset:0;background-image:linear-gradient(rgb(255 255 255 / .05) 1px,transparent 1px),linear-gradient(90deg,rgb(255 255 255 / .05) 1px,transparent 1px);background-size:44px 44px"></div>
    <svg width="1200" height="630" viewBox="0 0 1200 630" style="position:absolute;inset:0" fill="none" stroke-linejoin="round">${adern}${pulse}${schellen}</svg>
    <div class="og-logo" style="position:absolute;left:64px;top:56px;padding:10px 14px;background:#fff;border-radius:4px"></div>
    <p style="position:absolute;left:66px;top:186px;margin:0;font-family:var(--font-display);font-size:19px;font-weight:500;letter-spacing:.16em;text-transform:uppercase;color:#b9c7d8">Noutem (Nothum) · Lëtzebuerg</p>
    <h1 style="position:absolute;left:62px;top:226px;margin:0;font-family:var(--font-display);font-size:76px;line-height:1;font-weight:800;letter-spacing:0;text-transform:uppercase;color:#fff">Electricité<br><span style="color:#ffca24">Biesen</span></h1>
    <p style="position:absolute;left:66px;top:412px;margin:0;font-family:var(--font-display);font-size:22px;font-weight:400;letter-spacing:.12em;text-transform:uppercase;color:#fff">Elektriker · Électricien · Electrician</p>
  `;
  og.querySelector('.og-logo').appendChild(logo);
  logo.style.cssText = 'display:block;height:72px;width:auto;padding:0;box-shadow:none';
  document.body.appendChild(og);
  await document.fonts.ready;
  await new Promise((r) => setTimeout(r, 400));
});
const bild = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: 1200, height: 630 } });
await browser.close();
await sharp(bild).png({ compressionLevel: 9, palette: true, quality: 92 }).toFile(pfad('public/og/biesen.png'));
console.log('public/og/biesen.png geschrieben');
