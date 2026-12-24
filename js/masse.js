// Alle Maße des Bunkers in Metern. Bild, Berührung und Prüfskript rechnen mit denselben Zahlen.
// x: längs des Hauptgangs (0 = Innenseite der Außenwand am Eingang), y: hoch (0 = Fußboden), z: quer (negativ = Norden)
export const M = {
  radius: 0.28, auge: 1.62, augeGeduckt: 1.0,
  start: { x: -4, z: -7.4, gier: Math.PI, nick: 0 },
  aussenwand: 3, bodenplatte: 2, innenwand: 0.3,      // 3 m und 2 m belegt (Ausweichsitz NRW), Innenwand nachempfunden
  sockel: 1.25,                                        // Höhe des graugrünen Farbsockels
  drucktuer: { breite: 0.8, hoehe: 1.85, blatt: 0.2 }, // belegt: Schweizer Panzertür PT1
  tuer: { breite: 0.9, hoehe: 1.95 },                  // nachempfunden
};

// Räume: lichte Innenmaße. art 'beton' = roher Beton, sonst gestrichene Wand mit Sockel.
export const RAEUME = [
  { name: 'tunnel', titel: 'Eingangstunnel', x0: -5, x1: -3, z0: -9, z1: 1, h: 2.5, art: 'beton' },
  { name: 'schleuse', titel: 'Schleuse', x0: 0, x1: 3, z0: -1.25, z1: 1.25, h: 2.4 },
  { name: 'deko', titel: 'Entgiftung', x0: 0, x1: 3, z0: -3.85, z1: -1.55, h: 2.4 },
  { name: 'gang', titel: 'Hauptgang', x0: 3.3, x1: 29.3, z0: -0.8, z1: 0.8, h: 2.4 },
  { name: 'technik', titel: 'Technikraum', x0: 3.3, x1: 9.3, z0: -9.1, z1: -1.1, h: 2.4, art: 'beton', kalt: true },
  { name: 'schlaf1', titel: 'Schlafraum 1', x0: 9.6, x1: 14.6, z0: -9.1, z1: -1.1, h: 2.4 },
  { name: 'aufenthalt', titel: 'Aufenthaltsraum', x0: 14.9, x1: 19.9, z0: -8.1, z1: -1.1, h: 2.4 },
  { name: 'schlaf2', titel: 'Schlafraum 2', x0: 20.2, x1: 25.2, z0: -9.1, z1: -1.1, h: 2.4 },
  { name: 'kranken', titel: 'Krankenraum', x0: 25.5, x1: 29.3, z0: -6.1, z1: -1.1, h: 2.4 },
  { name: 'fernmelde', titel: 'Fernmelderaum', x0: 3.3, x1: 7.3, z0: 1.1, z1: 6.1, h: 2.4 },
  { name: 'wasch', titel: 'Waschraum', x0: 7.6, x1: 10.6, z0: 1.1, z1: 6.1, h: 2.4 },
  { name: 'vorrat', titel: 'Vorratsraum', x0: 10.9, x1: 15.9, z0: 1.1, z1: 6.1, h: 2.4 },
  { name: 'filter', titel: 'Wasser und Sandfilter', x0: 16.2, x1: 22.2, z0: 1.1, z1: 6.1, h: 2.4, art: 'beton', kalt: true },
  { name: 'buero', titel: 'Büro', x0: 22.5, x1: 26.5, z0: 1.1, z1: 6.1, h: 2.4 },
];
export const raum = n => RAEUME.find(r => r.name === n);

// Durchgänge durch die Wände. achse = Richtung, in der man hindurchgeht.
const nord = (name, x0) => ({ name, x0, x1: x0 + M.tuer.breite, z0: -1.1, z1: -0.8, h: M.tuer.hoehe, achse: 'z', raum: name, seite: -1 });
const sued = (name, x0) => ({ name, x0, x1: x0 + M.tuer.breite, z0: 0.8, z1: 1.1, h: M.tuer.hoehe, achse: 'z', raum: name, seite: 1 });
export const DURCHGAENGE = [
  { name: 'aussentuer', x0: -3, x1: 0, z0: -0.4, z1: 0.4, h: M.drucktuer.hoehe, achse: 'x' },
  { name: 'schleusentuer', x0: 3, x1: 3.3, z0: -0.4, z1: 0.4, h: M.drucktuer.hoehe, achse: 'x' },
  { name: 'dekotuer', x0: 1.05, x1: 1.95, z0: -1.55, z1: -1.25, h: M.tuer.hoehe, achse: 'z' },
  nord('technik', 5.85), nord('schlaf1', 11.65), nord('aufenthalt', 16.95), nord('schlaf2', 22.25), nord('kranken', 26.95),
  sued('fernmelde', 4.85), sued('wasch', 8.65), sued('vorrat', 12.95), sued('filter', 18.75), sued('buero', 24.05),
];

// Türen der Räume: Band an der Ecke (x, z) der Öffnung, das Blatt schlägt in den Raum auf. offen: 1 = steht im rechten Winkel offen, 0 = zu.
export const TUEREN = [...DURCHGAENGE.filter(p => p.raum), { ...DURCHGAENGE.find(p => p.name === 'dekotuer'), seite: -1 }].map(p => {
  const s = p.seite, z = s < 0 ? p.z0 : p.z1;
  return { name: p.name, x: p.x0, z, seite: s, breite: p.x1 - p.x0, offen: 1, ziel: 1,
    auf: s < 0 ? { x0: p.x0 - 0.06, x1: p.x0 - 0.01, z0: z - 0.9, z1: z } : { x0: p.x0 - 0.06, x1: p.x0 - 0.01, z0: z, z1: z + 0.9 },
    zu: s < 0 ? { x0: p.x0, x1: p.x1, z0: z - 0.06, z1: z - 0.005 } : { x0: p.x0, x1: p.x1, z0: z + 0.005, z1: z + 0.06 } };
});

// Einrichtung: Grundfläche je Stück. Bild (dinge.js) und Berührung benutzen dieselbe Liste.
const d = (typ, x0, x1, z0, z1, mehr = {}) => ({ typ, x0, x1, z0, z1, ...mehr });
function schlafraum(r) {
  const l = [];
  for (let i = 0; i < 3; i++) { const z = r.z0 + 0.1 + i * 2.05; l.push(d('bett', r.x0 + 0.05, r.x0 + 0.85, z, z + 1.95), d('bett', r.x1 - 0.85, r.x1 - 0.05, z, z + 1.95)); }
  l.push(d('spind', r.x0 + 0.05, r.x0 + 1.25, r.z1 - 0.5, r.z1 - 0.02, { blick: -1 }), d('spind', r.x1 - 1.25, r.x1 - 0.05, r.z1 - 0.5, r.z1 - 0.02, { blick: -1 }));
  const m = (r.x0 + r.x1) / 2; l.push(d('tisch', m - 0.45, m + 0.45, r.z0 + 0.1, r.z0 + 0.8, { klein: true }));
  return l;
}
export const DINGE = [
  // Technikraum
  d('aggregat', 5.3, 8.3, -6.4, -5.0), d('schaltschrank', 3.35, 3.8, -5.0, -3.6), d('toepfe', 8.5, 9.25, -8.8, -6.4), d('luefter', 4.0, 5.0, -9.05, -8.3),
  d('tank', 8.5, 9.25, -3.6, -2.0), d('werkbank', 3.35, 4.0, -3.2, -1.6),
  ...schlafraum(raum('schlaf1')), ...schlafraum(raum('schlaf2')),
  // Aufenthaltsraum
  d('tisch', 15.4, 17.0, -7.3, -5.3), d('tisch', 17.8, 19.4, -7.3, -5.3), d('kueche', 14.95, 15.55, -4.3, -1.6), d('herd', 19.25, 19.85, -4.3, -2.3),
  // Krankenraum
  d('krankenbett', 25.55, 26.45, -6.0, -4.05), d('krankenbett', 28.35, 29.25, -6.0, -4.05), d('schrank', 28.75, 29.25, -2.6, -1.6),
  // Fernmelderaum
  d('pult', 3.6, 7.0, 5.4, 6.05, { lang: 'x' }), d('pult', 3.35, 4.0, 2.2, 4.6, { lang: 'z' }), d('schrank', 6.8, 7.25, 2.0, 3.6),
  // Waschraum
  d('rinne', 7.65, 8.05, 1.9, 4.0), d('kabinen', 8.6, 10.55, 4.9, 6.05),
  // Vorratsraum
  d('regal', 10.95, 11.45, 1.6, 5.9), d('regal', 15.35, 15.85, 1.6, 5.9), d('regal', 13.15, 13.65, 3.0, 5.9),
  // Wasser und Sandfilter
  d('wassertank', 16.25, 20.25, 4.45, 6.05), d('sandfilter', 20.9, 22.15, 1.6, 3.6), d('pumpe', 16.3, 17.0, 1.5, 2.3),
  // Büro
  d('pult', 23.6, 25.4, 4.2, 5.0, { lang: 'x', frei: true }), d('schrank', 22.55, 23.0, 2.5, 4.5), d('schrank', 26.0, 26.45, 3.0, 4.2),
  // Entgiftung
  d('bank', 0.05, 0.4, -3.8, -2.4), d('tonne', 2.5, 2.95, -3.8, -3.35),
  // Tor am Tunnelende und die beiden offenen Drucktüren
  d('tor', -5, -3, -9, -8.85), d('drucktuer', -3.85, -3, 0.45, 0.65, { band: [-3, 0.45], auf: 'x-' }), d('drucktuer', 2.15, 3.0, 0.45, 0.65, { band: [3, 0.45], auf: 'x-' }),
  // Türblätter der Räume: stehen offen, im rechten Winkel in den Raum
  // Türblätter der Räume: lassen sich mit E öffnen und schließen (siehe TUEREN), am Anfang stehen sie offen
  ...TUEREN.map(t => Object.assign(d('tuerblatt', t.auf.x0, t.auf.x1, t.auf.z0, t.auf.z1), { tuer: t })),
];
// Tür auf oder zu: Die Grundfläche für die Berührung wechselt mit.
export function tuerStellen(t, auf) { t.ziel = auf ? 1 : 0; Object.assign(DINGE.find(q => q.tuer === t), auf ? t.auf : t.zu); }

// Lampen: Hauptgang alle 3,7 m, große Räume zwei, kleine eine.
export const LAMPEN = (() => {
  const l = [];
  for (const r of RAEUME) {
    const bx = r.x1 - r.x0, bz = r.z1 - r.z0, y = r.h - 0.17, mx = (r.x0 + r.x1) / 2, mz = (r.z0 + r.z1) / 2, kalt = !!r.kalt;
    const ab = l.length;
    if (r.name === 'gang') for (let i = 0; i < 7; i++) l.push({ x: 5 + i * 3.7, y, z: 0, raum: r.name, kalt, aus: i % 2 === 1, watt: 35, flackert: i === 4 });   // jede zweite Lampe im Gang ist ausgefallen: helle Inseln, dunkle Stellen dazwischen
    else if (r.name === 'tunnel') for (const z of [-7, -4, -0.5]) l.push({ x: mx, y, z, raum: r.name, kalt });
    else if (bx * bz < 12) l.push({ x: mx, y, z: mz, raum: r.name, kalt });
    else if (bz >= bx) l.push({ x: mx, y, z: r.z0 + bz * 0.27, raum: r.name, kalt }, { x: mx, y, z: r.z0 + bz * 0.73, raum: r.name, kalt });
    else l.push({ x: r.x0 + bx * 0.27, y, z: mz, raum: r.name, kalt }, { x: r.x0 + bx * 0.73, y, z: mz, raum: r.name, kalt });
    if (kalt) for (const q of l.slice(ab)) { q.roehre = true; q.y = r.h - 0.1; }   // kalte Räume: Leuchtstoffröhren längs x
  }
  return l;
})();

// Ist an dieser Stelle Platz für einen Menschen mit Radius r?
export function imRaum(x, z, r = 0) {
  for (const q of RAEUME) if (x >= q.x0 + r && x <= q.x1 - r && z >= q.z0 + r && z <= q.z1 - r) return q.name;
  const e = r + 0.01;
  for (const p of DURCHGAENGE) {
    if (p.achse === 'x' ? (x >= p.x0 - e && x <= p.x1 + e && z >= p.z0 + r && z <= p.z1 - r) : (x >= p.x0 + r && x <= p.x1 - r && z >= p.z0 - e && z <= p.z1 + e)) return p.name;
  }
  return '';
}
export function anDing(x, z, r = 0) {
  for (const q of DINGE) if (x > q.x0 - r && x < q.x1 + r && z > q.z0 - r && z < q.z1 + r) return q.typ;
  return '';
}
export const frei = (x, z, r = M.radius) => !!imRaum(x, z, r) && !anDing(x, z, r);

export function zufall(saat) {
  let s = saat >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
