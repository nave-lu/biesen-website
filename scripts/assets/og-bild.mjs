/**
 * Open-Graph-Bild (1200 × 630) im Handwerk-Design, für alle Seiten, solange kein freigegebenes
 * Fotopaar da ist (danach erzeugt der Build og/startseite.png aus dem Abendfoto).
 * Das Dorf am Abend aus der Startseite (src/components/Horizont.astro), daneben Name, Ort und Logo.
 * Nimmt die echte Seite als Vorlage, damit Schrift und Zeichnung genau wie auf der Website aussehen:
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
await page.evaluateOnNewDocument(() => localStorage.setItem('biesen-licht', 'an'));
await page.goto(`${B}/fr/`, { waitUntil: 'networkidle0' });
await page.evaluate(async () => {
  const svg = document.querySelector('svg.horizont').cloneNode(true);
  const logo = document.querySelector('.kopf__logo img').cloneNode(true);
  logo.removeAttribute('srcset');
  logo.removeAttribute('sizes');
  document.body.innerHTML = '';
  document.body.style.margin = '0';
  const og = document.createElement('div');
  og.style.cssText =
    'position:relative;width:1200px;height:630px;overflow:hidden;background:var(--color-papier);background-image:var(--korn)';
  og.innerHTML = `
    <div style="position:absolute;left:64px;top:56px;padding:10px 14px;background:#fff;border-radius:10px;box-shadow:0 0 30px rgb(255 202 36 / .25)"></div>
    <h1 style="position:absolute;left:64px;top:186px;margin:0;max-width:640px;font-size:80px;line-height:1.02;color:var(--color-nuecht)">Electricité <span style="color:#ffd257;text-shadow:0 0 28px rgb(255 202 36 / .45)">Biesen</span></h1>
    <p style="position:absolute;left:66px;top:368px;margin:0;font-size:26px;line-height:1.4;color:var(--color-leiendaach);max-width:420px">Noutem (Nothum), Lëtzebuerg<br>Elektriker · Électricien · Electrician</p>
  `;
  og.firstElementChild.appendChild(logo);
  logo.style.cssText = 'display:block;height:72px;width:auto;padding:0;box-shadow:none';
  svg.style.cssText = 'position:absolute;right:-40px;bottom:-10px;width:700px;height:auto';
  og.appendChild(svg);
  document.body.appendChild(og);
  await document.fonts.ready;
  await new Promise((r) => setTimeout(r, 400));
});
const bild = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: 1200, height: 630 } });
await browser.close();
await sharp(bild).png({ compressionLevel: 9, palette: true, quality: 92 }).toFile(pfad('public/og/biesen.png'));
console.log('public/og/biesen.png geschrieben');
