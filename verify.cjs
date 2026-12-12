// Plays all four levels in a browser, with mistakes on purpose, and checks the rules of skolappar.
// Run with a server in this folder on port 8767: python3 -m http.server 8767 & node verify.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const URL = process.env.URL || 'http://localhost:8767/';
let ok = 0, bad = 0;
const check = (cond, what) => { if (cond) ok++; else { bad++; console.log('  FEL:', what); } };
const state = (p) => p.evaluate(() => window.__hotell());
const floorOf = (n) => Math.floor(n / 10);

async function next(p) { await p.click('#nasta'); await p.waitForTimeout(80); }
async function press(p, f) { await p.click(`.hknapp[data-floor="${f}"]`); await p.waitForFunction((f) => { const s = window.__hotell(); return s.lift === f && (!s.busy || s.done); }, f); await p.waitForTimeout(80); }
const another = (s) => [1, 2, 3, 4, 5].find((f) => f !== floorOf(s.n) && f !== s.lift);
const otherFloor = (n) => (floorOf(n) === 1 ? 2 : floorOf(n) - 1);

async function playFloor(p, mistakes) {
  for (let k = 0; k < 20; k++) {
    if (!(await p.isVisible('#spel'))) return;
    const s = await state(p);
    check((await p.textContent('#bricka-nr')) === String(s.n), 'nivå 1: brickan visar rumsnumret');
    if (mistakes && k === 0) {
      await press(p, otherFloor(s.n));
      check((await state(p)).misses === 1 && (await p.textContent('#bubbla')).includes('första talet'), 'nivå 1: fel våning ger ledtråden om första talet');
      await press(p, another(await state(p)));
      check(await p.isVisible(`.hknapp[data-floor="${floorOf(s.n)}"].visa`), 'nivå 1: rätt knapp blinkar efter två fel');
    }
    await press(p, floorOf(s.n));
    check((await state(p)).done, `nivå 1: våning ${floorOf(s.n)} för rum ${s.n}`);
    await next(p);
  }
}
async function playRoom(p, mistakes, n) {
  for (let k = 0; k < 20; k++) {
    if (!(await p.isVisible('#spel'))) return;
    const s = await state(p);
    if (n === 3) check(!(await p.evaluate((r) => getComputedStyle(document.querySelector(`.dorr[data-room="${r}"] .nr`)).color === 'rgba(0, 0, 0, 0)' ? '' : 'syns', s.n)), 'nivå 3: dörrarna har inga synliga nummer');
    if (mistakes && k === 0) {
      await p.click(`.dorr[data-room="${s.n}"]`);
      check((await p.textContent('#bubbla')).includes('hissen'), `nivå ${n}: en dörr innan hissen ger "åk hissen först"`);
    }
    await press(p, floorOf(s.n));
    if (mistakes && k === 0) {
      const wrong = s.n % 10 === 1 ? s.n + 1 : s.n - 1;
      await p.click(`.dorr[data-room="${wrong}"]`);
      check((await p.textContent('#bubbla')).startsWith(`Det där är rum ${wrong}`), `nivå ${n}: fel dörr säger sitt nummer`);
      await p.click(`.dorr[data-room="${wrong}"]`);
      check(await p.isVisible(`.dorr[data-room="${s.n}"].visa`), `nivå ${n}: rätt dörr blinkar efter två fel`);
    }
    await p.click(`.dorr[data-room="${s.n}"]`);
    const t = await state(p);
    check(t.done && (await p.isVisible(`.dorr[data-room="${s.n}"] .gast-i`)), `nivå ${n}: gästen är framme i rum ${s.n}`);
    await next(p);
  }
}
async function playRead(p, mistakes) {
  for (let k = 0; k < 20; k++) {
    if (!(await p.isVisible('#spel'))) return;
    const s = await state(p);
    check(await p.isVisible(`.dorr[data-room="${s.n}"].vinkar`), 'nivå 4: gästen vinkar från rummet');
    const opts = await p.$$eval('.svarkort', (bs) => bs.map((b) => Number(b.dataset.n)));
    check(opts.length === 3 && opts.includes(s.n), 'nivå 4: tre nummer att välja bland');
    if (mistakes && k === 0) {
      const wrong = opts.find((o) => o !== s.n);
      await p.click(`.svarkort[data-n="${wrong}"]`);
      check((await state(p)).misses === 1 && (await p.isDisabled(`.svarkort[data-n="${wrong}"]`)), 'nivå 4: fel nummer räknas och släcks');
    }
    await p.click(`.svarkort[data-n="${s.n}"]`);
    check((await state(p)).done && (await p.textContent('#bricka-nr')) === String(s.n), `nivå 4: rum ${s.n}`);
    await next(p);
  }
}

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1024, height: 768 } });
  const p = await ctx.newPage();
  const errors = [], audio = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  p.on('response', (r) => { if (r.url().includes('/ljud/')) audio.push([r.url(), r.status()]); });
  await p.goto(URL);

  const plays = { 1: playFloor, 2: (p, m) => playRoom(p, m, 2), 3: (p, m) => playRoom(p, m, 3), 4: playRead };
  for (const n of [1, 2, 3, 4]) {
    console.log(`Nivå ${n}`);
    await p.click('#tillbaka').catch(() => {});
    if (!(await p.isVisible('#start'))) await p.click('#hem');
    await p.locator('.niva').nth(n - 1).click();
    await plays[n](p, true);
    check(await p.isVisible('#slut'), `nivå ${n}: rundan tar slut`);
    check((await p.textContent('#kan-nu')).startsWith('Det här kan du nu'), `nivå ${n}: "Det här kan du nu"`);
    // a round without mistakes moves the child on
    await p.click('#igen');
    await plays[n](p, false);
    const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('kottens-hotell')));
    check(saved.best[n] === 3, `nivå ${n}: tre stjärnor utan fel`);
    check(saved.level === Math.min(n + 1, 4), `nivå ${n}: nästa nivå sparas`);
    await p.click('#tillbaka');
  }

  console.log('Ljud och filer');
  await p.waitForTimeout(1500);
  check(audio.length > 20, 'repliker spelas');
  check(audio.every(([, s]) => s === 200 || s === 206 || s === 304), 'alla repliker finns: ' + audio.filter(([, s]) => s >= 400).map(([u]) => u).join(' '));
  const lines = JSON.parse(fs.readFileSync('ljud/lines.json', 'utf8'));
  const missing = Object.keys(lines).filter((k) => !fs.existsSync(`ljud/${k}.mp3`));
  check(!missing.length, 'en fil per replik: ' + missing.join(' '));
  const used = await p.evaluate(async () => (await import('./hotell.js')).allLines().map((t) => (window.__lid = 0, t)));
  const ids = await p.evaluate(async (ts) => { const m = await import('./hotell.js'); return ts.map(m.lineId); }, used);
  check(ids.every((id) => lines[id]), 'lines.json har alla repliker');
  const src = fs.readFileSync('app.js', 'utf8') + fs.readFileSync('index.html', 'utf8');
  check(!/speechSynthesis/.test(src), 'ingen webbläsarröst');
  check(!/toca/i.test(src + fs.readFileSync('hotell.js', 'utf8')), 'inget om Toca');
  check(!errors.length, 'inga fel i konsolen: ' + errors.join(' | '));

  console.log('Kottens hörn');
  for (const [w, h] of [[1024, 768], [768, 1024], [390, 844]]) {
    await p.setViewportSize({ width: w, height: h });
    for (const screen of ['start', 'spel']) {
      if (screen === 'start') { if (!(await p.isVisible('#start'))) await p.click('#hem'); }
      else { await p.locator('.niva').nth(1).click(); await p.waitForTimeout(200); }
      const inCorner = await p.evaluate(() => [...document.querySelectorAll('button, img, h1, h2, p, .hotell, .prickar')]
        .filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.height && getComputedStyle(el).visibility !== 'hidden' && r.left < 80 && r.top < 80 && r.right > 0 && r.bottom > 0; })
        .map((el) => el.id || el.className));
      check(!inCorner.length, `${w}x${h} ${screen}: hörnet är tomt ${inCorner.join(',')}`);
      const small = await p.evaluate(() => [...document.querySelectorAll('button')]
        .filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.height && (r.width < 44 || r.height < 44); })
        .map((el) => `${el.id || el.className} ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`));
      check(!small.length, `${w}x${h} ${screen}: knappar minst 44 px ${small.join(', ')}`);
      check(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${w}x${h} ${screen}: ingen sidledsscroll`);
    }
    await p.click('#hem');
  }

  await b.close();
  console.log(bad ? `${bad} fel av ${ok + bad}` : `${ok} kontroller, alla rätt`);
  process.exit(bad ? 1 : 0);
})();
