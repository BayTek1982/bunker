// Echte Oberflächen: eigene Kacheln (werkzeug/texturen.py), im Bildpunkt gemischt mit Schmutz, abgeplatzter Farbe, Rost und Nässe.
// Koordinaten kommen in Metern aus bau.js; "teil" = (Zufallszahl je Bauteil, 0).
import * as THREE from 'three';
import { vec2, vec3, float, texture, uv, attribute, positionWorld, normalWorldGeometry, normalMap, mix, smoothstep, fract, max, clamp, sqrt, dot, step } from 'three/tsl';
import { STOFFE } from './stoffe.js';

const GROESSE = { beton: 2.4, estrich: 3.0, rost: 0.8, holz: 0.8 };   // Meter je Kachel
export async function texturenLaden() {
  const hol = async (datei, farbe) => {
    const a = await fetch('texturen/' + datei + '.webp'); if (!a.ok) throw new Error('Oberfläche fehlt: ' + datei);
    const t = new THREE.Texture(await createImageBitmap(await a.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = farbe ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t;
  };
  const T = {}; await Promise.all([hol('fleck').then(t => T.fleck = t), ...Object.keys(GROESSE).flatMap(n => [hol(n + '-f', true).then(t => T[n + 'F'] = t), hol(n + '-n').then(t => T[n + 'N'] = t)])]);
  return T;
}

const ton = h => { const c = new THREE.Color(h); return vec3(c.r, c.g, c.b); };
const normale = xy => { const q = clamp(xy, -0.96, 0.96); return normalMap(vec3(q.mul(0.5).add(0.5), sqrt(max(0.05, dot(q, q).oneMinus())).mul(0.5).add(0.5))); };
const band = (a, b, c, d, x) => smoothstep(a, b, x).mul(smoothstep(c, d, x).oneMinus());

export function stoffeBauen(T) {
  const w = positionWorld, u = uv(), teil = attribute('teil', 'vec2'), zufall = teil.x, S = {};
  for (const [n, [farbe, rau, metall]] of Object.entries(STOFFE)) S[n] = new THREE.MeshStandardNodeMaterial({ color: farbe, roughness: rau, metalness: metall });
  const lies = (n, p) => { const q = p.div(GROESSE[n]), a = texture(T[n + 'F'], q).rgb.toVar(), b = texture(T[n + 'N'], q).toVar(); return { f: a, n: b.xy.mul(2).sub(1), rauh: b.z, h: b.w }; };
  const fleck = p => texture(T.fleck, p).toVar(), steig = f => f.yz.mul(2).sub(1);
  const neu = (n, farbe, rauh, xy, metall = STOFFE[n][2], mehr = {}) => { const m = S[n] = new THREE.MeshStandardNodeMaterial(mehr); m.colorNode = farbe; m.roughnessNode = clamp(rauh, 0.05, 1); m.metalnessNode = float(metall); if (xy) m.normalNode = normale(xy); return m; };
  const versetzt = u.add(vec2(fract(zufall.mul(17.3)), fract(zufall.mul(5.7))).mul(4)), stueckTon = zufall.mul(0.5).add(0.75);   // jedes Bauteil ein anderer Ausschnitt und Ton
  const oben = smoothstep(0.6, 0.9, normalWorldGeometry.y);

  // Roher Schalungsbeton: Wasserläufer von oben, Kalk, dunkler feuchter Fuß
  {
    const p = lies('beton', u), a = fleck(u.div(7.3).add(0.21)), b = fleck(u.div(1.9).add(0.4)), lauf = fleck(vec2(u.x.div(1.3), u.y.div(11))).w;
    let f = p.f.mul(mix(1.1, 0.78, smoothstep(0.4, 0.75, a.x)));
    f = f.mul(mix(1, 0.62, smoothstep(0.5, 0.78, lauf).mul(smoothstep(0.1, 2.0, w.y).mul(0.6).add(0.3))));
    f = mix(f, ton(0xb8b4a6), smoothstep(0.66, 0.8, b.w).mul(smoothstep(0.5, 0.7, lauf)).mul(0.35));
    f = f.mul(mix(0.62, 1, smoothstep(0.0, 0.5, w.y.add(b.x.sub(0.5).mul(0.5)))));
    neu('beton', f, p.rauh, p.n.mul(1.3));
  }
  // Decke: Schalungsbeton mit feuchten Flecken und Rostfahnen
  {
    const p = lies('beton', u.add(vec2(0.37, 0.11))), a = fleck(u.div(5.1)), b = fleck(u.div(1.3).add(0.3)), fl = smoothstep(0.55, 0.72, a.w.mul(0.6).add(b.x.mul(0.4)));
    let f = p.f.mul(0.95).mul(mix(1.05, 0.7, fl)); f = mix(f, ton(0x6b4a30), smoothstep(0.7, 0.8, b.w).mul(fl).mul(0.4));
    neu('decke', f, p.rauh, p.n.mul(1.3));
  }
  // Gestrichene Wand: Ölfarbe auf Beton, vergilbt, Schmutzläufer, am Fuß und an feuchten Stellen abgeplatzt
  const anstrich = (n, rauh, sockel) => {
    const p = lies('beton', u), a = fleck(u.div(6.1).add(vec2(0.13, 0.4))), b = fleck(u.div(1.7).add(0.27)), c = fleck(u.div(0.37)), lauf = fleck(vec2(u.x.div(1.1), u.y.div(9))).w;
    const s = a.x.mul(0.5).add(b.x.mul(0.5)).add(smoothstep(0.5, 0.0, w.y).mul(0.10)).add(smoothstep(2.0, 2.4, w.y).mul(0.05)).toVar();
    const ab = smoothstep(0.672, 0.680, s).toVar(), kante = band(0.654, 0.672, 0.680, 0.692, s);
    let f = ton(STOFFE[n][0]).mul(mix(0.86, 1.08, smoothstep(0.3, 0.7, a.w))).mul(c.x.mul(0.14).add(0.93));
    f = f.mul(mix(1, 0.7, smoothstep(0.5, 0.75, lauf).mul(0.75)));
    f = mix(f, f.mul(vec3(0.86, 0.8, 0.66)), smoothstep(0.45, 0.8, b.w).mul(0.5));
    f = f.mul(mix(0.72, 1, smoothstep(0.02, 0.35, w.y.add(b.x.sub(0.5).mul(0.3)))));
    if (sockel) f = f.mul(mix(1, 0.62, band(1.205, 1.215, 1.25, 1.26, w.y.add(c.w.sub(0.5).mul(0.012)))));   // dunkler Abschlussstrich
    f = mix(f, p.f.mul(mix(1, 0.7, kante)), ab);
    neu(n, f, mix(mix(rauh, rauh + 0.2, c.x), p.rauh, ab), mix(p.n.mul(0.35), p.n.mul(1.2), ab).add(steig(b).mul(kante).mul(1.2)));
  };
  anstrich('wand', 0.7, false); anstrich('sockel', 0.36, true);
  // Boden: graue Bodenfarbe, abgelaufen bis auf den Estrich, feuchte und nasse Stellen
  {
    const v = vec2(w.x, w.z.negate()), p = lies('estrich', v), a = fleck(v.div(6.7)), b = fleck(v.div(1.9).add(0.2)), c = fleck(v.div(0.41));
    const lackweg = smoothstep(0.46, 0.60, a.x.mul(0.45).add(b.x.mul(0.55))).toVar();
    const technik = step(3.3, w.x).mul(step(w.x, 9.3)).mul(step(w.z, -1.1)).mul(step(-9.1, w.z));   // im Technikraum grüne Bodenfarbe (Zielbild 3)
    let f = mix(mix(ton(0x6a6e69), ton(0x2f5341), technik).mul(c.x.mul(0.2).add(0.9)), p.f, lackweg);
    const tief = a.w.mul(0.6).add(b.w.mul(0.4)).sub(p.h.sub(0.5).mul(0.1)), nass = smoothstep(0.64, 0.67, tief).mul(oben).toVar(), feucht = smoothstep(0.54, 0.66, tief).mul(oben);
    f = f.mul(mix(1, 0.55, feucht)).mul(mix(1, 0.75, nass));
    const m = neu('boden', f, mix(mix(mix(0.3, p.rauh.mul(0.8), lackweg), 0.22, feucht), 0.06, nass), mix(p.n.mul(mix(0.3, 1, lackweg)), vec2(0), nass)); m.userData.nass = nass;
  }
  // Lack auf Stahl: stößt ab, Rost darunter, Rostläufer
  const lack = (n, { schwelle = 0.66, rauh = STOFFE[n][1], grund = 0x8a7a5c } = {}) => {
    const q = versetzt, r = lies('rost', q), a = fleck(q.div(2.3)), b = fleck(q.div(0.61).add(0.4)), lauf = fleck(vec2(q.x.div(0.6), q.y.div(5))).w;
    const s = a.x.mul(0.5).add(b.x.mul(0.5)).toVar(), rost = smoothstep(schwelle, schwelle + 0.008, s), ring = band(schwelle - 0.022, schwelle - 0.014, schwelle, schwelle + 0.006, s), blase = band(schwelle - 0.03, schwelle, schwelle, schwelle + 0.02, s);
    let f = ton(STOFFE[n][0]).mul(stueckTon.mul(0.3).add(0.78)).mul(mix(0.85, 1.12, smoothstep(0.3, 0.7, a.w))).mul(b.w.mul(0.25).add(0.88));
    f = mix(f, ton(grund), ring.mul(0.6)); f = mix(f, r.f.mul(0.8), smoothstep(0.55, 0.76, lauf).mul(0.45)); f = mix(f, r.f, rost);
    return neu(n, f, mix(mix(rauh, rauh + 0.2, b.x), r.rauh, rost), mix(steig(b).mul(0.05), r.n, rost).add(steig(b).mul(blase).mul(0.8)), mix(STOFFE[n][2], 0.05, rost));
  };
  lack('stahl', { schwelle: 0.68 }); lack('drucktuer', { schwelle: 0.655 }); lack('gruen', { schwelle: 0.64 }); lack('gestell', { schwelle: 0.69 }); lack('eisen', { schwelle: 0.6, grund: 0x4a3a2c });
  for (const n of ['rohrgelb', 'rohrrot', 'rohrblau']) lack(n, { schwelle: 0.665 });
  lack('rot', { schwelle: 0.67 });
  lack('email', { schwelle: 0.73, grund: 0x222220 });
  { const b = fleck(versetzt.div(0.9)), c = fleck(versetzt.div(0.12)); neu('blech', ton(STOFFE.blech[0]).mul(c.x.mul(0.35).add(0.8)).mul(mix(1.05, 0.7, smoothstep(0.5, 0.8, b.w))), c.w.mul(0.3).add(0.35), steig(c).mul(0.05)); }
  { const r = lies('rost', versetzt); neu('rost', r.f.mul(1.2), r.rauh, r.n); }
  // Stoffe
  const tuch = (n, k, falten, streifen = 0) => { const b = fleck(versetzt.div(0.5)), c = fleck(versetzt.div(k)); let f = ton(STOFFE[n][0]).mul(b.x.mul(0.5).add(0.75)).mul(c.w.mul(0.3).add(0.85)).mul(stueckTon.mul(0.4).add(0.6)); if (streifen) f = f.mul(mix(1, vec3(0.62, 0.68, 0.8), step(0.78, fract(u.x.div(streifen))))); neu(n, f, float(0.95), steig(c).mul(0.35).add(steig(b).mul(falten))); };
  tuch('wolle', 0.05, 0.5); tuch('matratze', 0.09, 0.25, 0.06); tuch('kissen', 0.07, 0.4); tuch('leinen', 0.04, 0.5);
  // Holz, Karton, Sand, Gummi
  { const p = lies('holz', versetzt), b = fleck(w.xz.add(w.y).div(1.7)), c = new THREE.Color(STOFFE.holz[0]), hell = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; neu('holz', p.f.mul(hell / 0.1).clamp(0, 1).mul(stueckTon).mul(mix(1.15, 0.6, smoothstep(0.5, 0.7, b.x))), p.rauh, p.n); }
  { const b = fleck(versetzt.div(0.7)), c = fleck(versetzt.div(0.06)); neu('karton', ton(STOFFE.karton[0]).mul(b.x.mul(0.5).add(0.72)).mul(stueckTon.mul(0.5).add(0.55)).mul(mix(1, 0.6, smoothstep(0.6, 0.8, b.w))), float(0.92), steig(c).mul(0.12)); }
  { const b = fleck(versetzt.div(0.25)), c = fleck(versetzt.div(0.04)); neu('sand', ton(STOFFE.sand[0]).mul(b.x.mul(0.5).add(0.7)).mul(c.x.mul(0.5).add(0.75)), float(1), steig(c).mul(0.6).add(steig(b).mul(0.4))); }
  { const b = fleck(versetzt.div(0.6)); neu('gummi', ton(0x141414).mul(b.x.mul(1.2).add(0.6)), b.x.mul(0.3).add(0.6), steig(b).mul(0.08)); }
  return S;
}
