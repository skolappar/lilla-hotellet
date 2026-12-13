// What the game is about: the hotel, its rooms, the guests, the levels and what Kotten says.
// The engine is app.js.
//
// A room number is an address: the first digit is the floor, the second the door.
// Room 34 is on floor 3, the fourth door from the lift.
export const FLOORS = 5;
export const DOORS = 6;
export const ROOMS = [];
for (let f = 1; f <= FLOORS; f++) for (let d = 1; d <= DOORS; d++) ROOMS.push(f * 10 + d);
export const floorOf = (n) => Math.floor(n / 10);
export const doorOf = (n) => n % 10;
export const isRoom = (n) => ROOMS.includes(n);

export const GUESTS = [
  { id: 'rav', name: 'Räven' }, { id: 'bjorn', name: 'Björnen' }, { id: 'hare', name: 'Haren' },
  { id: 'igelkott', name: 'Igelkotten' }, { id: 'uggla', name: 'Ugglan' }, { id: 'alg', name: 'Älgen' },
];

const ORD = ['', 'första', 'andra', 'tredje', 'fjärde', 'femte', 'sjätte'];
export const SAY = {
  want: (n) => `Rum ${n}, tack!`,
  onFloor: (n) => `Rum ${n} ligger på våning ${floorOf(n)}.`,
  door: (n) => `Rum ${n} är den ${ORD[doorOf(n)]} dörren.`,
  thatIs: (n) => `Det där är rum ${n}.`,
  where: (n) => `Våning ${floorOf(n)}, den ${ORD[doorOf(n)]} dörren.`,
  floor: (f) => `Det här är våning ${f}.`,
  forsta: 'Det första talet är våningen.',
  andra: 'Det andra talet är dörren.',
  hiss: 'Tryck på hissknappen.',
  hissForst: 'Åk hissen till rätt våning först.',
  dorr: 'Tryck på rätt dörr.',
  vilket: 'Vilket nummer har rummet?',
  framme: 'Gästen är framme!',
  ratt: 'Rätt!',
  enGang: 'Den här tar vi en gång till.',
  rundaKlar: 'Rundan är klar!',
};

export const LEVELS = [
  {
    n: 1, name: 'Våningen', short: 'Det första talet', kind: 'floor', count: 6,
    intro: 'Välkommen till Kottens hotell! Gästerna säger sitt rumsnummer. Det första talet är våningen.',
    learned: 'Det här kan du nu: det första talet i rumsnumret är våningen.',
  },
  {
    n: 2, name: 'Dörren', short: 'Hela rumsnumret', kind: 'room', count: 6, numbers: true,
    intro: 'Åk hissen till rätt våning och tryck sedan på rätt dörr. Det andra talet är dörren.',
    learned: 'Det här kan du nu: hitta ett rum med hjälp av rumsnumret.',
  },
  {
    n: 3, name: 'Räkna dörrarna', short: 'Inga nummer på dörrarna', kind: 'room', count: 6, numbers: false,
    intro: 'Nu har dörrarna inga nummer. Det andra talet säger vilken dörr det är, räknat från hissen.',
    learned: 'Det här kan du nu: tiotalet säger våningen och entalet säger dörren.',
  },
  {
    n: 4, name: 'Vilket rum?', short: 'Läs av rummet', kind: 'read', count: 6,
    intro: 'En gäst vinkar från sitt rum. Vilket nummer har rummet?',
    learned: 'Det här kan du nu: läsa av rumsnumret när du ser var rummet ligger.',
  },
];

// ---- recorded lines: the file name of a line, and how it is read (numbers in words) ----
export function lineId(text) {
  return text.toLowerCase().replace(/[åä]/g, 'a').replace(/ö/g, 'o').replace(/é/g, 'e')
    .replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-+|-+$/g, '');
}
const ONES = ['', 'ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio'];
const TEENS = { 10: 'tio', 11: 'elva', 12: 'tolv', 13: 'tretton', 14: 'fjorton', 15: 'femton', 16: 'sexton' };
const TENS = ['', '', 'tjugo', 'trettio', 'fyrtio', 'femtio'];
export function words(n) {
  if (n < 10) return ONES[n];
  if (TEENS[n]) return TEENS[n];
  return TENS[Math.floor(n / 10)] + ONES[n % 10];
}
export const spoken = (text) => text.replace(/\d+/g, (m) => words(Number(m)));

export function allLines() {
  const out = new Set();
  for (const n of ROOMS) [SAY.want(n), SAY.onFloor(n), SAY.door(n), SAY.thatIs(n), SAY.where(n)].forEach((t) => out.add(t));
  for (let f = 1; f <= FLOORS; f++) out.add(SAY.floor(f));
  for (const v of Object.values(SAY)) if (typeof v === 'string') out.add(v);
  for (const l of LEVELS) { out.add(l.intro); out.add(l.learned); }
  return [...out];
}
