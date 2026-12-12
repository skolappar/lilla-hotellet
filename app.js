// The engine: screens, the hotel, the lift, Kotten's voice and the round. What is in the hotel is in hotell.js.
import { FLOORS, DOORS, ROOMS, GUESTS, LEVELS, SAY, floorOf, doorOf, isRoom, lineId } from './hotell.js';

const $ = (id) => document.getElementById(id);
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const slow = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- kept on this device only ----
const KEY = 'kottens-hotell';
const store = {
  read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } },
  write(patch) { try { localStorage.setItem(KEY, JSON.stringify({ ...this.read(), ...patch })); } catch { /* private mode */ } },
};
const report = (name, value) => window.skolappar?.event(name, value);

// ---- the revision, from <head> ----
(() => {
  const meta = (n) => document.querySelector(`meta[name="skolappar:${n}"]`)?.content?.trim();
  if (meta('version')) $('version').textContent = `Version ${meta('version')}${meta('updated') ? ` · uppdaterad ${meta('updated')}` : ''}`;
})();

// ---- sound: tones made in the browser ----
let soundOn = store.read().sound !== false;
let actx;
function tone(notes) {
  if (!soundOn) return;
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    let at = actx.currentTime;
    for (const [hz, s] of notes) {
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = hz; g.gain.setValueAtTime(0.12, at); g.gain.exponentialRampToValueAtTime(0.001, at + s);
      o.connect(g).connect(actx.destination); o.start(at); o.stop(at + s); at += s * 0.8;
    }
  } catch { /* no sound here */ }
}
const sounds = {
  right: () => tone([[660, 0.1], [880, 0.16]]),
  wrong: () => tone([[260, 0.18], [220, 0.22]]),
  step: () => tone([[520, 0.04]]),
  done: () => tone([[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.3]]),
};

// ---- Kotten's voice: recorded lines (ljud/<id>.mp3), played one after another (a queue). Only what the
// child just did may cut a line off. No browser speech: a line without a file is only shown. ----
let queue = [];
let playing = null;
function playNext() {
  if (playing || !queue.length) return;
  const text = queue.shift();
  if (!soundOn) { queue = []; return; }
  const a = new Audio(`ljud/${lineId(text)}.mp3`);
  playing = a;
  const next = () => { if (playing === a) { playing = null; playNext(); } };
  a.addEventListener('ended', next);
  a.addEventListener('error', next);
  a.play().catch(next);
}
function stopVoice() { queue = []; if (playing) { playing.pause(); playing = null; } }
function say(lines, { mood, now = false, good = false } = {}) {
  lines = (Array.isArray(lines) ? lines : [lines]).filter(Boolean);
  if (now) stopVoice();
  $('bubbla').textContent = lines.join(' ');
  $('bubbla').classList.toggle('bra', good);
  if (mood) $('kotten').src = `kotten/${mood}.svg`;
  queue.push(...lines);
  playNext();
}

function paintSound() {
  for (const b of [$('ljud1'), $('ljud2')]) {
    b.textContent = soundOn ? '🔊' : '🔇';
    b.setAttribute('aria-pressed', String(soundOn));
    b.setAttribute('aria-label', soundOn ? 'Ljud på' : 'Ljud av');
  }
}
for (const b of [$('ljud1'), $('ljud2')]) b.addEventListener('click', () => {
  soundOn = !soundOn; store.write({ sound: soundOn });
  if (!soundOn) { stopVoice(); report('sound_off'); }
  paintSound();
});

// ---- screens ----
const show = (name) => ['start', 'spel', 'slut'].forEach((s) => { $(s).hidden = s !== name; });

function paintLevels() {
  const saved = store.read();
  const cur = saved.level || 1;
  const box = $('nivaer');
  box.replaceChildren();
  for (const l of LEVELS) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'niva';
    b.setAttribute('aria-current', String(l.n === cur));
    const best = saved.best?.[l.n] || 0;
    b.innerHTML = `<b>${l.n}. ${l.name}</b><span>${l.short}</span><span class="st" aria-label="${best} av 3 stjärnor">${'★'.repeat(best)}${'☆'.repeat(3 - best)}</span>`;
    b.addEventListener('click', () => startRound(l.n));
    box.append(b);
  }
}

// ---- the hotel: built once ----
const doorEl = (n) => document.querySelector(`.dorr[data-room="${n}"]`);
const btnEl = (f) => document.querySelector(`.hknapp[data-floor="${f}"]`);
(function build() {
  const box = $('fasad');
  for (let row = 0; row <= FLOORS; row++) {
    const f = FLOORS - row; // the top row is the top floor; the last row is the entrance (0)
    const num = document.createElement('div');
    num.className = 'vnr'; num.dataset.floor = f; num.textContent = f ? String(f) : 'E';
    num.style.gridRow = String(row + 1); num.style.gridColumn = '1';
    box.append(num);
    if (!f) {
      const e = document.createElement('div');
      e.className = 'entre'; e.style.gridRow = String(row + 1);
      e.innerHTML = '<span>Entré</span>';
      box.append(e);
      continue;
    }
    for (let d = 1; d <= DOORS; d++) {
      const n = f * 10 + d;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'dorr'; b.dataset.room = n;
      b.style.gridRow = String(row + 1); b.style.gridColumn = String(d + 2);
      b.setAttribute('aria-label', `Dörr ${d} på våning ${f}`);
      b.innerHTML = `<span class="nr">${n}</span><span class="blad"></span>`;
      b.addEventListener('click', () => onDoor(n));
      box.append(b);
    }
  }
  const shaft = document.createElement('div');
  shaft.className = 'schakt';
  shaft.innerHTML = '<div class="korg" id="korg"><img src="kotten/vantar.svg" alt="Kotten i hissen"></div>';
  box.append(shaft);
  const panel = $('hisspanel');
  for (let f = 1; f <= FLOORS; f++) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'hknapp'; b.dataset.floor = f; b.textContent = String(f);
    b.setAttribute('aria-label', `Våning ${f}`);
    b.addEventListener('click', () => onFloor(f));
    panel.append(b);
  }
})();

// ---- the lift ----
let lift = 0;
function placeLift(animate) {
  const korg = $('korg'), cell = document.querySelector(`.vnr[data-floor="${lift}"]`), shaft = korg.parentElement;
  if (!animate) korg.style.transition = 'none';
  korg.style.top = `${cell.offsetTop - shaft.offsetTop + 3}px`;
  korg.style.height = `${cell.offsetHeight - 6}px`;
  if (!animate) { void korg.offsetWidth; korg.style.transition = ''; }
  document.querySelectorAll('.vnr').forEach((v) => v.classList.toggle('lyser', Number(v.dataset.floor) === lift && lift > 0));
  document.querySelectorAll('.hknapp').forEach((b) => b.classList.toggle('lyser', Number(b.dataset.floor) === lift));
}
addEventListener('resize', () => placeLift(false));
async function moveLift(f) {
  const steps = Math.abs(f - lift);
  lift = f;
  const ms = slow() ? 260 + steps * 220 : 20;
  $('korg').style.transitionDuration = `${ms}ms`;
  placeLift(true);
  await wait(ms + 40);
}

// ---- the round ----
let round = null; // { level, list, at, clean, missed, extra, guests }
let task = null;  // { n, kind, misses, floorMisses, doorMisses, done, text }
let busy = false;

function startRound(n) {
  const level = LEVELS.find((l) => l.n === n);
  store.write({ level: n });
  // six rooms, never two in a row on the same floor
  const pool = shuffle(ROOMS), list = [];
  for (const r of pool) { if (list.length === level.count) break; if (!list.length || floorOf(list[list.length - 1]) !== floorOf(r)) list.push(r); }
  round = { level, list, at: 0, clean: 0, missed: [], extra: false, guests: shuffle(GUESTS) };
  show('spel');
  $('niva-namn').innerHTML = `Nivå ${n}<span class="lang"> · ${level.name}</span>`;
  report('round_start');
  report('level', n);
  stopVoice();
  startTask();
}

function paintDots() {
  const box = $('prickar');
  box.replaceChildren();
  for (let k = 0; k < round.list.length; k++) {
    const i = document.createElement('i');
    if (k < round.at) i.className = 'gjord'; else if (k === round.at) i.className = 'nu';
    box.append(i);
  }
  box.setAttribute('aria-valuemax', String(round.list.length));
  box.setAttribute('aria-valuenow', String(round.at));
}

function startTask() {
  const level = round.level, n = round.list[round.at];
  const guest = round.guests[round.at % round.guests.length];
  task = { n, kind: level.kind, guest, misses: 0, floorMisses: 0, doorMisses: 0, done: false };
  busy = false;
  paintDots();
  document.querySelectorAll('.dorr').forEach((d) => {
    d.classList.remove('ratt', 'fel', 'visa', 'vinkar', 'oppen', 'visad', 'pa-vaning');
    d.querySelector('.gast-i')?.remove();
    d.tabIndex = level.kind === 'room' ? 0 : -1;
  });
  $('fasad').classList.toggle('dorrar-utan', level.kind === 'read' || level.numbers === false);
  document.querySelector('.spel').classList.toggle('dorr-val', level.kind === 'room');
  lift = 0;
  placeLift(false);
  $('gast-bild').src = `bilder/${guest.id}.svg`;
  $('gast-bild').alt = guest.name;
  $('nasta').hidden = true;
  $('hisspanel').hidden = level.kind === 'read';
  $('svar').hidden = level.kind !== 'read';
  const first = round.at === 0 && !round.extra;
  const pre = first ? [level.intro] : [];
  if (level.kind === 'read') {
    paintTag(null);
    const d = doorEl(n);
    d.classList.add('vinkar');
    d.insertAdjacentHTML('beforeend', `<img class="gast-i" src="bilder/${guest.id}.svg" alt="">`);
    paintChoices();
    ask(SAY.vilket, pre);
  } else {
    paintTag(n);
    ask(SAY.hiss, [...pre, SAY.want(n)]);
  }
}
function paintTag(n) {
  $('bricka-nr').innerHTML = n === null ? '?' : `<span class="tio">${floorOf(n)}</span>${doorOf(n)}`;
}
function ask(text, before = []) {
  task.text = text;
  $('fraga').textContent = text;
  say(before.some((b) => b.endsWith(text)) ? before : [...before, text], { mood: 'vantar' });
}

// what happened stays until the child presses Nästa
function taskDone(lines) {
  task.done = true;
  busy = true;
  sounds.done();
  say(lines, { now: true, mood: 'jublar', good: true });
  const isExtra = round.extra && round.at === round.list.length - 1;
  if (!isExtra) { if (task.misses === 0) round.clean += 1; else round.missed.push(task.n); }
  $('nasta').hidden = false;
  $('nasta').focus({ preventScroll: true });
}
function miss(lines, el) {
  task.misses += 1;
  sounds.wrong();
  if (el) { el.classList.remove('fel'); void el.offsetWidth; el.classList.add('fel'); setTimeout(() => el.classList.remove('fel'), 450); }
  say(lines, { now: true, mood: 'forsok' });
}
function flash(el) { el.classList.remove('visa'); void el.offsetWidth; el.classList.add('visa'); setTimeout(() => el.classList.remove('visa'), 2100); report('hint'); }

$('nasta').addEventListener('click', () => {
  round.at += 1;
  if (round.at === round.list.length && !round.extra && round.missed.length) {
    round.extra = true;
    round.list.push(round.missed[0]);
    stopVoice();
    say(SAY.enGang, { mood: 'vantar' });
  }
  if (round.at >= round.list.length) return endRound();
  startTask();
});

// ---- the lift buttons ----
async function onFloor(f) {
  if (!task || task.done || busy || task.kind === 'read') return;
  if (f === lift) return;
  busy = true;
  stopVoice();
  await moveLift(f);
  busy = false;
  const n = task.n;
  if (f === floorOf(n)) {
    sounds.right();
    if (task.kind === 'floor') return taskDone(SAY.onFloor(n));
    document.querySelectorAll(`.dorr`).forEach((d) => d.classList.toggle('pa-vaning', floorOf(Number(d.dataset.room)) === f));
    task.text = SAY.dorr;
    $('fraga').textContent = SAY.dorr;
    return say([SAY.floor(f), SAY.dorr], { mood: 'gillar' });
  }
  task.floorMisses += 1;
  document.querySelectorAll('.dorr').forEach((d) => d.classList.remove('pa-vaning'));
  miss([SAY.floor(f), task.floorMisses === 1 ? SAY.forsta : SAY.onFloor(n)]);
  if (task.floorMisses === 2) flash(btnEl(floorOf(n)));
}

// ---- the doors ----
function onDoor(room) {
  if (!task || task.done || busy || task.kind !== 'room') return;
  const n = task.n, el = doorEl(room);
  if (floorOf(room) !== lift) return miss(SAY.hissForst, el);
  if (room === n) {
    el.classList.add('ratt', 'oppen', 'visad');
    el.insertAdjacentHTML('beforeend', `<img class="gast-i" src="bilder/${task.guest.id}.svg" alt="">`);
    sounds.right();
    return taskDone([SAY.framme, SAY.door(n)]);
  }
  task.doorMisses += 1;
  el.classList.add('visad');
  miss([SAY.thatIs(room), task.doorMisses === 1 ? SAY.andra : SAY.door(n)], el);
  if (task.doorMisses === 2) flash(doorEl(n));
}

// ---- level 4: three numbers to choose from; 42 and 24 side by side ----
function paintChoices() {
  const n = task.n, f = floorOf(n), d = doorOf(n);
  const opts = [n];
  const swapped = d * 10 + f;
  if (swapped !== n && isRoom(swapped)) opts.push(swapped);
  for (const x of shuffle([n - 1, n + 1, n + 10, n - 10])) if (opts.length < 3 && isRoom(x) && !opts.includes(x)) opts.push(x);
  const box = $('svar');
  box.replaceChildren();
  for (const o of shuffle(opts)) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'svarkort'; b.dataset.n = o; b.textContent = String(o);
    b.addEventListener('click', () => choose(o, b));
    box.append(b);
  }
}
function choose(o, b) {
  if (!task || task.done || busy) return;
  const n = task.n;
  if (o === n) {
    b.classList.add('ratt');
    paintTag(n);
    doorEl(n).classList.add('visad', 'ratt');
    sounds.right();
    return taskDone(SAY.onFloor(n));
  }
  b.disabled = true;
  const hint = floorOf(o) === floorOf(n) ? [SAY.door(o), SAY.andra] : [SAY.onFloor(o), SAY.forsta];
  miss(task.misses >= 1 ? [hint[0], SAY.where(n)] : hint);
}

// ---- the end of a round ----
function endRound() {
  const n = round.level.n, count = round.level.count, clean = round.clean;
  const stars = clean >= count ? 3 : clean >= count / 2 ? 2 : 1;
  const saved = store.read();
  const best = { ...(saved.best || {}) };
  best[n] = Math.max(best[n] || 0, stars);
  const next = n < LEVELS.length && clean >= count * 0.75 ? n + 1 : n;
  store.write({ best, level: next });
  report('round_done', Math.round((clean / count) * 100));
  show('slut');
  $('slut-stjarnor').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  $('slut-stjarnor').setAttribute('aria-label', `${stars} av 3 stjärnor`);
  $('slut-rad').textContent = `${clean} av ${count} gäster utan fel.`;
  $('kan-nu').textContent = round.level.learned;
  $('vidare').hidden = n >= LEVELS.length;
  stopVoice();
  $('bubbla').textContent = '';
  queue.push(SAY.rundaKlar, round.level.learned);
  playNext();
}
$('igen').addEventListener('click', () => startRound(round.level.n));
$('vidare').addEventListener('click', () => startRound(Math.min(round.level.n + 1, LEVELS.length)));
$('tillbaka').addEventListener('click', () => { stopVoice(); paintLevels(); show('start'); });
$('hem').addEventListener('click', () => { stopVoice(); busy = false; paintLevels(); show('start'); });
$('las').addEventListener('click', () => {
  if (!task) return;
  say(task.kind === 'read' || task.done ? task.text : [SAY.want(task.n), task.text], { now: true });
});
$('spela').addEventListener('click', () => startRound(store.read().level || 1));

paintSound();
paintLevels();
show('start');

// test hook
window.__hotell = () => ({
  level: round?.level.n, kind: task?.kind, at: round?.at, n: task?.n, lift, done: task?.done, misses: task?.misses, busy,
  round: round && { list: round.list, clean: round.clean },
});
