// Echte Oberflächen: Kacheln aus freien Fotos (werkzeug/fotokacheln.py, QUELLEN.md), im Bildpunkt gemischt mit Schmutz, abgeplatzter Farbe, Rost und Nässe.
// Koordinaten kommen in Metern aus bau.js; "teil" = (Zufallszahl je Bauteil, 1 auf den Kanten), "rand" = Abstand zu den vier Rändern der Fläche.
import * as THREE from 'three';
import { vec2, vec3, float, texture, uv, attribute, positionWorld, normalWorldGeometry, normalMap, mix, smoothstep, fract, max, clamp, sqrt, dot, step, min, abs, positionView, normalView, dFdx, dFdy, length, cameraPosition, positionViewDirection, pow, reflector, screenCoordinate, interleavedGradientNoise, time } from 'three/tsl';
import { STOFFE } from './stoffe.js';

const GROESSE = { beton: 2.4, estrich: 3.0, putz: 1.6, rost: 0.8, holz: 0.8, wolle: 0.128 };   // Meter je Kachel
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
  const rd = attribute('rand', 'vec4'), seitlich = min(rd.x, rd.y), ecke = min(seitlich, min(rd.z, rd.w));   // Meter bis zur nächsten Kante oder Ecke
  // Gestrichene Wand: dicke Ölfarbe auf Putz. Darunter ein älterer grüner Anstrich, dann der Beton. Abgeplatzt am Fuß, an Kanten und feuchten Stellen.
  const anstrich = (n, rauh, sockel) => {
    const p = lies('putz', u), g = lies('beton', u), a = fleck(u.div(6.1).add(vec2(0.13, 0.4))), b = fleck(u.div(1.7).add(0.27)), c = fleck(u.div(0.37)), lauf = fleck(vec2(u.x.div(1.1), u.y.div(9))).w, lauf2 = fleck(vec2(u.x.div(0.43).add(0.3), u.y.div(4.5))).w;
    const s = a.x.mul(0.5).add(b.x.mul(0.5)).add(smoothstep(0.45, 0.0, w.y).mul(0.11)).add(smoothstep(2.0, 2.4, w.y).mul(0.05)).add(smoothstep(0.09, 0.0, seitlich).mul(0.12)).add(g.h.sub(0.5).mul(0.05)).add(c.x.sub(0.5).mul(0.05)).toVar();
    const ab = smoothstep(0.712, 0.716, s).toVar(), alt = smoothstep(0.694, 0.698, s).toVar(), kante = band(0.681, 0.694, 0.695, 0.697, s).add(band(0.702, 0.712, 0.713, 0.715, s));
    let f = ton(STOFFE[n][0]).mul(mix(0.88, 1.06, smoothstep(0.3, 0.7, a.w))).mul(c.x.mul(0.10).add(0.95)).mul(mix(1, dot(p.f, vec3(0.33)).div(0.3), 0.35));
    f = f.mul(mix(vec3(1), vec3(0.62, 0.55, 0.42), smoothstep(0.52, 0.8, lauf).mul(0.45).add(smoothstep(0.62, 0.82, lauf2).mul(0.25))));
    f = mix(f, f.mul(vec3(0.84, 0.77, 0.6)), smoothstep(0.42, 0.8, b.w).mul(0.55));
    f = mix(f, ton(0x5a3a22), smoothstep(0.68, 0.84, lauf2).mul(smoothstep(0.55, 0.7, b.w)).mul(0.5));   // Rostfahnen
    f = f.mul(mix(vec3(0.42, 0.36, 0.28), vec3(1), smoothstep(-0.02, 0.32, w.y.add(b.x.sub(0.5).mul(0.35)))));   // Schmutz am Fuß
    f = f.mul(mix(0.72, 1, smoothstep(0.0, 0.22, seitlich.add(b.x.sub(0.5).mul(0.2)))));
    if (sockel) f = f.mul(mix(1, 0.6, band(1.215, 1.221, 1.246, 1.25, w.y.add(c.w.sub(0.5).mul(0.008)))));   // dunkler Abschlussstrich
    f = mix(f, mix(ton(0x6f7a66), ton(0x8d8672), c.w).mul(mix(1.1, 0.8, b.x)), alt); f = mix(f, g.f.mul(mix(1, 0.7, kante)), ab); f = f.mul(mix(1, 0.72, kante));
    const grob = steig(fleck(u.div(3.1).add(0.6))).mul(0.035);   // die Wand ist nicht ganz eben: Glanzlichter laufen unruhig
    const m = neu(n, f, mix(mix(rauh, rauh + 0.22, c.x.mul(0.6).add(smoothstep(0.5, 0.75, lauf).mul(0.4))), g.rauh, max(ab, alt.mul(0.6))), mix(p.n.mul(0.75).add(steig(c).mul(0.05)), g.n.mul(1.3), ab).add(grob).add(steig(b).mul(kante).mul(1.5))); m.userData.schmutz = true;
  };
  anstrich('wand', 0.34, false); anstrich('sockel', 0.24, true);
  // Boden: graue Bodenfarbe, abgelaufen bis auf den Zement, feuchte und nasse Stellen, Schmutz an den Wänden
  {
    const v = vec2(w.x, w.z.negate()), p = lies('estrich', v), a = fleck(v.div(6.7)), b = fleck(v.div(1.9).add(0.2)), c = fleck(v.div(0.41)), k = fleck(vec2(v.x.div(0.9), v.y.div(1.3)).add(0.7));
    const lackweg = smoothstep(0.592, 0.602, a.x.mul(0.45).add(b.x.mul(0.55)).add(p.h.sub(0.5).mul(0.09)).add(c.x.sub(0.5).mul(0.06))).toVar();
    const technik = step(3.3, w.x).mul(step(w.x, 9.3)).mul(step(w.z, -1.1)).mul(step(-9.1, w.z));   // im Technikraum grüne Bodenfarbe (Zielbild 3)
    const farbe = mix(ton(0x6b6d66), ton(0x1f5740), technik).mul(c.x.mul(0.18).add(0.91)).mul(mix(1, dot(p.f, vec3(0.33)).div(0.16), 0.22)).mul(mix(1.08, 0.82, smoothstep(0.35, 0.7, b.w)));
    let f = mix(farbe, p.f.mul(1.05), lackweg);
    const dreck = smoothstep(0.34, 0.0, ecke.add(b.x.sub(0.5).mul(0.34)).add(c.x.sub(0.5).mul(0.12))).toVar();
    f = mix(f, mix(ton(0x3a2c1f), ton(0x5e4a34), c.w).mul(p.h.mul(0.7).add(0.65)), dreck.mul(0.8));
    f = f.mul(mix(1, 0.86, smoothstep(0.6, 0.75, k.w)));
    const tief = a.w.mul(0.6).add(b.w.mul(0.4)).sub(p.h.sub(0.5).mul(0.14)), nass = smoothstep(0.625, 0.65, tief).mul(oben).mul(dreck.oneMinus()).toVar(), feucht = smoothstep(0.56, 0.635, tief).mul(oben);
    f = f.mul(mix(1, 0.5, feucht)).mul(mix(1, 0.75, nass));
    const rauh = mix(mix(mix(c.x.mul(0.12).add(b.x.mul(0.22)).add(0.06), p.rauh.mul(0.8), lackweg), 0.2, feucht), 0.02, nass), xy = mix(p.n.mul(mix(0.13, 1, lackweg)).add(steig(k).mul(0.01)), steig(k).mul(0.004), nass);
    const m = neu('boden', f, mix(rauh, 0.85, dreck.mul(nass.oneMinus())), xy); Object.assign(m.userData, { nass, xy });
  }
  // Lack auf Stahl: stößt ab, besonders an den Kanten; darunter Grundierung und Rost, Rostläufer
  const kant = teil.y, blank = 0x6a6660;
  const lack = (n, { schwelle = 0.66, rauh = STOFFE[n][1], grund = 0x8a7a5c } = {}) => {
    const q = versetzt, r = lies('rost', q), a = fleck(q.div(2.3)), b = fleck(q.div(0.61).add(0.4)), c = fleck(q.div(0.17)), lauf = fleck(n === 'zarge' ? vec2(q.x.div(0.6), q.y.div(5)) : vec2(w.x.add(w.z.mul(0.83)).div(0.6).add(zufall), w.y.div(5))).w;   // Rostläufer laufen immer nach unten
    const s = a.x.mul(0.5).add(b.x.mul(0.5)).add(r.h.sub(0.5).mul(0.05)).add(kant.mul(smoothstep(0.4, 0.7, b.w)).mul(0.10)).toVar(), rost = smoothstep(schwelle, schwelle + 0.005, s).toVar(), ring = band(schwelle - 0.022, schwelle - 0.016, schwelle, schwelle + 0.004, s), blase = band(schwelle - 0.03, schwelle, schwelle, schwelle + 0.01, s), hof = smoothstep(schwelle - 0.07, schwelle, s);
    let f = ton(STOFFE[n][0]).mul(stueckTon.mul(0.3).add(0.78)).mul(mix(0.82, 1.1, smoothstep(0.3, 0.7, a.w))).mul(b.w.mul(0.2).add(0.9)).mul(c.x.mul(0.12).add(0.94));
    f = mix(f, f.mul(vec3(0.6, 0.5, 0.38)), hof.mul(0.55)); f = mix(f, ton(grund), ring.mul(0.6)); f = mix(f, r.f.mul(0.9), smoothstep(0.55, 0.76, lauf).mul(0.4)); f = mix(f, mix(r.f, ton(blank), kant.mul(smoothstep(0.55, 0.7, c.w)).mul(0.6)), rost);
    return neu(n, f, mix(mix(rauh, rauh + 0.25, b.x), r.rauh, rost), mix(steig(c).mul(0.022).add(steig(b).mul(0.03)), r.n, rost).add(steig(b).mul(blase).mul(0.8)), mix(STOFFE[n][2], 0.05, rost));
  };
  lack('stahl', { schwelle: 0.69, rauh: 0.36 }); lack('zarge', { schwelle: 0.665, rauh: 0.34 }); lack('drucktuer', { schwelle: 0.655, rauh: 0.36 }); lack('gruen', { schwelle: 0.655, rauh: 0.3 }); lack('gestell', { schwelle: 0.69, rauh: 0.3 }); lack('eisen', { schwelle: 0.6, grund: 0x4a3a2c });
  for (const n of ['rohrgelb', 'rohrrot', 'rohrblau']) lack(n, { schwelle: 0.665, rauh: 0.34 });
  lack('rot', { schwelle: 0.67, rauh: 0.3 }); lack('email', { schwelle: 0.73, grund: 0x222220, rauh: 0.16 });
  { const b = fleck(versetzt.div(0.9)), c = fleck(versetzt.div(0.12)), l = lies('rost', versetzt); neu('blech', ton(STOFFE.blech[0]).mul(c.x.mul(0.3).add(0.82)).mul(mix(1.05, 0.62, smoothstep(0.5, 0.8, b.w))).mul(mix(vec3(1), l.f.mul(4), smoothstep(0.62, 0.8, b.x).mul(0.5))), c.w.mul(0.25).add(b.x.mul(0.2)).add(0.2), steig(c).mul(0.03).add(steig(b).mul(0.03))); }
  { const b = fleck(versetzt.div(0.5)), c = fleck(versetzt.div(0.11)); neu('messing', ton(STOFFE.messing[0]).mul(mix(1.1, 0.4, smoothstep(0.4, 0.7, b.x))).mul(c.x.mul(0.3).add(0.85)), b.w.mul(0.4).add(0.2), steig(c).mul(0.05)); }
  { const r = lies('rost', versetzt); neu('rost', r.f.mul(1.1), r.rauh, r.n); }
  { const b = fleck(versetzt.div(0.3)); neu('splitter', mix(ton(0xb5ad97), ton(0x5a4a38), step(0.45, zufall)).mul(b.x.mul(0.5).add(0.6)), float(0.85), steig(b).mul(0.2)); }
  // Stoffe
  const tuch = (n, k, falten, streifen = 0) => { const t = lies('wolle', versetzt.mul(k)), b = fleck(versetzt.div(0.5)), c = fleck(versetzt.div(0.13)), fern = smoothstep(3.5, 1.2, length(w.sub(cameraPosition)));
    let f = ton(STOFFE[n][0]).mul(b.x.mul(0.5).add(0.75)).mul(mix(1, t.f.r.mul(1.4).add(0.45), fern.mul(0.8).add(0.2))).mul(c.w.mul(0.2).add(0.9)).mul(stueckTon.mul(0.4).add(0.6)); if (streifen) f = f.mul(mix(1, vec3(0.62, 0.68, 0.8), step(0.78, fract(u.x.div(streifen)))));
    const m = neu(n, f, float(0.95), t.n.mul(fern).mul(0.5).add(steig(b).mul(falten)).add(steig(c).mul(falten * 0.5))); m.userData.flaum = true; };
  tuch('wolle', 1, 0.1); tuch('matratze', 2.2, 0.1, 0.06); tuch('kissen', 2.2, 0.12, 0.05); tuch('leinen', 1.4, 0.2);
  // Holz, Karton, Sand, Gummi
  { const p = lies('holz', versetzt), b = fleck(w.xz.add(w.y).div(1.7)), c = new THREE.Color(STOFFE.holz[0]), hell = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; neu('holz', p.f.mul(hell / 0.1).clamp(0, 1).mul(stueckTon).mul(mix(1.15, 0.6, smoothstep(0.5, 0.7, b.x))), p.rauh, p.n); }
  { const b = fleck(versetzt.div(0.7)), c = fleck(versetzt.div(0.06)); neu('karton', ton(STOFFE.karton[0]).mul(b.x.mul(0.5).add(0.72)).mul(stueckTon.mul(0.5).add(0.55)).mul(mix(1, 0.6, smoothstep(0.6, 0.8, b.w))), float(0.92), steig(c).mul(0.12)); }
  { const b = fleck(versetzt.div(0.25)), c = fleck(versetzt.div(0.04)); neu('sand', ton(STOFFE.sand[0]).mul(b.x.mul(0.5).add(0.7)).mul(c.x.mul(0.5).add(0.75)), float(1), steig(c).mul(0.6).add(steig(b).mul(0.4))); }
  { const b = fleck(versetzt.div(0.6)); neu('gummi', ton(0x141414).mul(b.x.mul(1.2).add(0.6)), b.x.mul(0.3).add(0.6), steig(b).mul(0.08)); }
  return S;
}

// Der Boden spiegelt: blank gelaufene Farbe verschwommen, Pfützen scharf. Flach gesehen stark, von oben kaum.
export function bodenSpiegel(S, szene) {
  const m = S.boden, r = reflector({ resolutionScale: 0.5, bounces: false, generateMipmaps: true }); r.target.rotation.x = -Math.PI / 2; r.target.position.set(12, 0.0005, 0); szene.add(r.target);
  const { xy, nass } = m.userData, rauh = m.roughnessNode, weit = length(positionWorld.sub(cameraPosition)), wurf = interleavedGradientNoise(screenCoordinate.add(time.mul(61))).sub(0.5), nahe = float(1).div(weit.mul(0.35).add(1));
  const weich = clamp(rauh.sub(0.04), 0, 0.6), versatz = vec2(xy.x.mul(0.14), xy.y.mul(0.1).add(wurf.mul(weich).mul(0.2))).mul(nahe.add(0.25));   // senkrecht verwischt: Lampen ziehen sich auf dem Boden in die Länge
  const bild = r.sample(r.uvNode.add(versatz)).level(weich.mul(9)).rgb, c = clamp(dot(positionViewDirection, normalView), 0, 1), glatt = rauh.mul(1.5).oneMinus().clamp(0, 1), F = float(0.04).add(pow(c.oneMinus(), 5).mul(0.9)).mul(mix(glatt.mul(glatt).mul(0.9), 1, nass));
  m.userData.spiegel = min(bild, vec3(6)).mul(F).mul(oben()); return r.reflector;
}
const oben = () => smoothstep(0.6, 0.9, normalWorldGeometry.y);
