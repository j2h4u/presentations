// Собирает YYYYMMDD/YYYYMMDD.pdf из каждого YYYYMMDD/index.html.
// Требование к докладу: слайды лежат прямыми детьми #deck, текущий помечен классом "on".
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const root = resolve(fileURLToPath(import.meta.url), '../../..');
const talks = readdirSync(root)
  .filter(d => /^\d{8}$/.test(d) && existsSync(join(root, d, 'index.html')))
  .sort();

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

for (const talk of talks) {
  try {
    await build(talk);
  } catch (e) {
    console.error(`::error file=${talk}/index.html::PDF не собран: ${e.message}`);
    process.exitCode = 1;
  }
}
await browser.close();

async function build(talk) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  try {
    // Открываем с диска, поэтому счётчик посещений GoatCounter не срабатывает.
    await page.goto(pathToFileURL(join(root, talk, 'index.html')).href);
    await page.emulateMedia({ media: 'screen' });

    const { count, width, height } = await page.evaluate(() => {
      const deck = document.getElementById('deck');
      if (!deck?.children.length) throw new Error('нет слайдов внутри #deck');
      // Свой размер слайда, без масштаба под окно: 1920×1080 у фиксированных, 1280×720 у резиновых.
      const width = deck.offsetWidth, height = deck.offsetHeight;

      // Прячем всё, кроме слайдов: прогресс, счётчик, кнопки.
      for (let el = deck; el !== document.body; el = el.parentElement) {
        el.dataset.pdfKeep = '';
        for (const s of el.parentElement.children) if (s !== el) s.style.setProperty('display', 'none', 'important');
      }
      for (const s of deck.children) s.classList.add('on');

      const css = document.createElement('style');
      css.textContent = `
        @page { size: ${width}px ${height}px; margin: 0 }
        *, *::before, *::after { animation: none !important; transition: none !important;
          -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important }
        html, body, [data-pdf-keep] { position: static !important; display: block !important;
          width: ${width}px !important; height: auto !important; min-height: 0 !important;
          margin: 0 !important; padding: 0 !important; transform: none !important; overflow: visible !important }
        #deck > * { position: relative !important; inset: auto !important; box-sizing: border-box !important;
          width: ${width}px !important; height: ${height}px !important; margin: 0 !important;
          overflow: hidden !important; visibility: visible !important; opacity: 1 !important;
          break-after: page; break-inside: avoid }
        #deck > :last-child { break-after: auto }`;
      document.head.append(css);
      return { count: deck.children.length, width, height };
    });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map(i => i.decode()));
    });

    let pdf = (await page.pdf({ printBackground: true, preferCSSPageSize: true })).toString('latin1');

    const pages = pdf.match(/\/Type\s*\/Page\b/g)?.length ?? 0;
    if (pages !== count) throw new Error(`слайдов ${count}, а страниц в PDF ${pages}`);

    // Дата доклада вместо времени сборки: без правок слайдов файл выходит байт в байт тем же.
    pdf = pdf.replace(/\((D:\d{14})([^)]*)\)/g, `(D:${talk}000000$2)`);

    const out = join(root, talk, `${talk}.pdf`);
    const bytes = Buffer.from(pdf, 'latin1');
    const same = existsSync(out) && readFileSync(out).equals(bytes);
    if (!same) writeFileSync(out, bytes);
    console.log(`${talk}: ${pages} стр., ${width}×${height}, ${Math.round(bytes.length / 1024)} КБ${same ? ', без изменений' : ''}`);
  } finally {
    await page.close();
  }
}
