// Bild und Steuerung. Das Lampenlicht ist in Blender vorberechnet (licht\). Mit ?behelf in der Adresse: einfache Lampen ohne Schatten.
import * as THREE from 'three';
import { Fn, pass, mrt, output, velocity, velocityViewZ, vec2, vec3, vec4, mix, smoothstep, length, uniform, screenUV, screenCoordinate, time, interleavedGradientNoise, convertToTexture } from 'three/tsl';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { Bau } from './bau.js';
import { baueBunker } from './bunker.js';
import { baueDinge, baueTuer } from './dinge.js';
import { Laeufer } from './laufen.js';
import { RAEUME, DURCHGAENGE, LAMPEN, TUEREN, tuerStellen } from './masse.js';
import { LEUCHTEN, LICHT, LICHTKARTE } from './stoffe.js';
import { lichtLaden, lichtAnlegen, helligkeit, flacker, glanzAnlegen, glanzSetzen, staubAnlegen, dunst } from './licht.js';
import { texturenLaden, stoffeBauen, bodenSpiegel } from './oberflaechen.js';
import { Ton } from './ton.js';

const el = id => document.getElementById(id);
function fehler(e) { console.error(e); el('start').classList.remove('aus'); el('meldung').textContent = 'Fehler: ' + (e?.message || e); }
addEventListener('error', e => fehler(e.error || e.message)); addEventListener('unhandledrejection', e => { if (e.reason?.name !== 'SecurityError' && e.reason?.name !== 'WrongDocumentError') fehler(e.reason); });

if (!navigator.gpu) throw new Error('Dieser Browser kann kein WebGPU. Bitte Chrome oder Edge benutzen.');
const renderer = new THREE.WebGPURenderer({ antialias: false });
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
document.body.prepend(renderer.domElement);
try { await renderer.init(); } catch (e) { throw new Error('Die Grafikkarte antwortet gerade nicht. Bitte die Seite neu laden (F5).', { cause: e }); }
renderer.onDeviceLost = i => { renderer.setAnimationLoop(null); fehler(new Error('Die Grafikkarte wurde zurückgesetzt. Bitte die Seite neu laden (F5). ' + (i?.message || ''))); };

const szene = new THREE.Scene(); szene.background = new THREE.Color(0x030303);
const kamera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 80); kamera.rotation.order = 'YXZ';

// Materialien: echte Oberflächen (oberflaechen.js), dazu die leuchtenden Lampengläser
const texturen = await texturenLaden(), materialien = stoffeBauen(texturen);
for (const [n, farbe] of Object.entries(LEUCHTEN)) materialien[n] = new THREE.MeshBasicMaterial({ color: farbe });
{ const c = new THREE.Color(LEUCHTEN.warm), m = materialien.flacker = new THREE.MeshBasicNodeMaterial(); m.colorNode = vec3(c.r, c.g, c.b).mul(flacker.mul(0.94).add(0.06)); }   // Glas der flackernden Lampe

const bau = new Bau(); baueBunker(bau); baueDinge(bau);
const behelf = new URLSearchParams(location.search).has('behelf');
const licht = behelf ? null : await lichtLaden();
let spiegel = null; if (licht) { lichtAnlegen(materialien, licht); spiegel = bodenSpiegel(materialien, szene); glanzAnlegen(materialien, licht); }
const netze = licht ? bau.netze(materialien, LICHTKARTE, licht.uv) : bau.netze(materialien); for (const n of netze.children) { n.castShadow = false; n.receiveShadow = false; n.matrixAutoUpdate = false; } szene.add(netze);
// Türen: jedes Blatt ein eigenes Teil, das sich um sein Band dreht
for (const t of TUEREN) { const b = new Bau(); baueTuer(b, t); t.teil = b.netze(materialien); t.teil.position.set(t.x, 0, t.z); szene.add(t.teil); }
const tuerDrehen = t => { t.teil.rotation.y = -t.seite * Math.PI / 2 * t.offen; };
TUEREN.forEach(tuerDrehen);
let dreiecke = 0; szene.traverse(n => { if (n.isMesh) dreiecke += (n.geometry.index ? n.geometry.index.count : n.geometry.attributes.position.count) / 3; });
const staub = licht ? staubAnlegen(szene) : null;

// Behelfslicht: schwaches Grundlicht und die acht nächsten Lampen (ohne Schatten, scheint darum durch Wände).
if (behelf) szene.add(new THREE.AmbientLight(0xffffff, LICHT.grund * Math.PI));
const lichter = !behelf ? [] : Array.from({ length: 8 }, () => { const l = new THREE.PointLight(LICHT.warm, LICHT.staerke, 11, 2); szene.add(l); return l; });
function lampenWaehlen(ort) {
  if (!behelf) { glanzSetzen(laeufer.x, laeufer.z, ort); return; }
  const nah = LAMPEN.filter(l => !l.aus).map(l => ({ l, d: Math.hypot(l.x - laeufer.x, l.z - laeufer.z) + (l.raum === ort ? 0 : 2.5) })).sort((a, b) => a.d - b.d);
  lichter.forEach((p, i) => { const l = nah[i].l; p.position.set(l.x, l.y - 0.1, l.z); p.color.set(l.kalt ? LICHT.kalt : LICHT.warm); });
}

// ---- Bildaufbau: Bunker -> dunkle Ecken -> Kantenglättung -> Leuchten der Lampen -> Kamera (Randabdunklung, Linse, Korn)
const belichtung = uniform(1.45), linse = uniform(1), pipeline = new THREE.RenderPipeline(renderer);
const grund = pass(szene, kamera); grund.setMRT(mrt({ output, velocity: vec3(velocity, velocityViewZ) })); grund.getTexture('velocity').type = THREE.HalfFloatType;
const tiefe = grund.getTextureNode('depth'), kontakt = ao(tiefe, null, kamera); kontakt.resolutionScale = 0.5; kontakt.radius.value = 0.3; kontakt.samples.value = 8; kontakt.distanceExponent.value = 1.5; kontakt.thickness.value = 0.6;
const farbig = grund.getTextureNode('output'), hell = farbig.rgb.dot(vec3(0.2126, 0.7152, 0.0722)), schatten = mix(kontakt.getTextureNode().r.mul(0.85).add(0.15), 1, smoothstep(0.5, 2.0, hell));
const ruhig = convertToTexture(traa(convertToTexture(vec4(farbig.rgb.mul(schatten), 1)), tiefe, grund.getTextureNode('velocity'), kamera)), schein = bloom(convertToTexture(vec4(ruhig.rgb.min(6), 1)), 0.32, 0.7, 1.5);
pipeline.outputNode = Fn(() => {
  const m = screenUV.sub(0.5), r2 = m.dot(m), k = linse.mul(0.07), o = m.mul(r2.mul(k).add(1).sub(k.mul(0.5))).add(0.5), saum = m.mul(r2).mul(linse.mul(0.003));
  const f = vec3(ruhig.sample(o.add(saum)).r, ruhig.sample(o).g, ruhig.sample(o.sub(saum)).b).add(schein.sample(o).rgb);
  const rand = mix(0.5, 1, smoothstep(0.95, 0.3, length(m.mul(vec2(1, 1.08))).mul(1.2)));
  return vec4(f.mul(rand).mul(belichtung).mul(interleavedGradientNoise(screenCoordinate.add(time.mul(61))).sub(0.5).mul(0.04).add(1)), 1);
})();

// Steuerung
const laeufer = new Laeufer(), tasten = new Set(), ton = new Ton(); let laeuft = false, zieht = false, messen = false;
const gefangen = () => document.pointerLockElement === renderer.domElement;
function spielen(an) { laeuft = an; if (an) ton.start(); el('start').classList.toggle('aus', an); if (!an && gefangen()) document.exitPointerLock(); }
el('start').addEventListener('click', () => { spielen(true); renderer.domElement.requestPointerLock()?.catch?.(() => {}); });
renderer.domElement.addEventListener('pointerdown', () => { zieht = true; if (laeuft && !gefangen()) renderer.domElement.requestPointerLock()?.catch?.(() => {}); });
addEventListener('pointerup', () => { zieht = false; });
addEventListener('pointermove', e => { if (!laeuft || !(gefangen() || zieht)) return; laeufer.gier -= e.movementX * 0.0022; laeufer.nick = Math.max(-1.45, Math.min(1.45, laeufer.nick - e.movementY * 0.0022)); });
document.addEventListener('pointerlockchange', () => { if (!gefangen() && laeuft && !zieht && !window.BU?.ohnePause) spielen(false); });
addEventListener('keydown', e => {
  if (e.code === 'F3') { e.preventDefault(); messen = !messen; el('info').style.display = messen ? 'block' : 'none'; return; }
  if (e.code === 'Escape') { spielen(false); return; }
  if (e.code === 'KeyM' && !e.repeat) ton.stumm = !ton.stumm;
  if (e.code === 'KeyE' && !e.repeat && laeuft) tuerBedienen();
  tasten.add(e.code); if (e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', e => tasten.delete(e.code)); addEventListener('blur', () => tasten.clear());
addEventListener('resize', () => groesse(innerWidth, innerHeight));
function groesse(b, h) { renderer.setSize(b, h, b === innerWidth && h === innerHeight); kamera.aspect = b / h; kamera.updateProjectionMatrix(); }
const eingabe = () => ({ vor: (tasten.has('KeyW') || tasten.has('ArrowUp') ? 1 : 0) - (tasten.has('KeyS') || tasten.has('ArrowDown') ? 1 : 0), seite: (tasten.has('KeyD') || tasten.has('ArrowRight') ? 1 : 0) - (tasten.has('KeyA') || tasten.has('ArrowLeft') ? 1 : 0), rennen: tasten.has('ShiftLeft') || tasten.has('ShiftRight'), ducken: tasten.has('KeyC'), springen: tasten.has('Space') });

// Türen: E öffnet oder schließt die Tür, vor der man steht. Sie bewegt sich nur, wenn niemand im Weg steht.
const blattMitte = t => { const w = -t.seite * Math.PI / 2 * t.offen; return [t.x + Math.cos(w) * t.breite / 2, t.z - Math.sin(w) * t.breite / 2]; };
function tuerNah() {
  let beste = null, bd = 1.7;
  for (const t of TUEREN) { const [mx, mz] = blattMitte(t), dx = mx - laeufer.x, dz = mz - laeufer.z, d = Math.hypot(dx, dz); if (d < bd && (-Math.sin(laeufer.gier) * dx - Math.cos(laeufer.gier) * dz) / (d + 0.01) > 0.3) { bd = d; beste = t; } }
  return beste;
}
function tuerBedienen(t = tuerNah()) {
  if (!t) return false; const auf = t.ziel < 0.5, r = auf ? t.auf : t.zu, e = 0.3;
  const imWeg = (laeufer.x > r.x0 - e && laeufer.x < r.x1 + e && laeufer.z > r.z0 - e && laeufer.z < r.z1 + e) || (Math.hypot(laeufer.x - t.x, laeufer.z - t.z) < t.breite + 0.3 && (laeufer.z - t.z) * t.seite > 0.02 && laeufer.x > t.x - 0.3);   // Ziel-Lage oder Schwenkbereich besetzt
  if (imWeg) { ton.tuer(t, 'klemmt'); return false; }
  tuerStellen(t, auf); ton.tuer(t, auf ? 'auf' : 'zu'); return true;
}
function tuerenBewegen(dt) { for (const t of TUEREN) if (t.offen !== t.ziel) { const vor = t.offen; t.offen = t.ziel > t.offen ? Math.min(t.ziel, t.offen + dt / 1.1) : Math.max(t.ziel, t.offen - dt / 1.1); tuerDrehen(t); if (t.offen === 0 && vor > 0) ton.tuer(t, 'schloss'); } }

// Die eine Ganglampe flackert: meist an, dann ein paar Zuckungen, selten kurz ganz aus
const fl = { wert: 1, bis: 3, art: 'an', naechst: 0 };
function flackern(t) {
  if (t > fl.bis) { const z = Math.random(); fl.art = fl.art !== 'an' ? 'an' : z < 0.7 ? 'zucken' : 'aus'; fl.bis = t + (fl.art === 'an' ? 1.5 + Math.random() * 6 : fl.art === 'zucken' ? 0.3 + Math.random() * 1.2 : 0.4 + Math.random() * 1.6); fl.naechst = 0; if (fl.art !== 'an') ton.flackern(fl.bis - t); }
  if (fl.art === 'an') fl.wert += (1 - fl.wert) * 0.3; else if (fl.art === 'aus') fl.wert *= 0.6; else if (t > fl.naechst) { fl.wert = [0.1, 1, 0.45, 1, 0.02, 0.8][Math.random() * 6 | 0]; fl.naechst = t + 0.03 + Math.random() * 0.08; }
  flacker.value = fl.wert * (0.97 + Math.random() * 0.03);
}

const titel = Object.fromEntries([...RAEUME.map(r => [r.name, r.titel]), ...DURCHGAENGE.map(p => [p.name, 'Tür'])]);
function kameraSetzen() {
  const g = laeufer.weg * Math.PI / 0.75;   // leichtes Wippen beim Gehen
  kamera.position.set(laeufer.x + Math.cos(laeufer.gier) * Math.sin(g) * 0.01, laeufer.y + laeufer.auge + Math.abs(Math.cos(g)) * 0.02 - 0.02, laeufer.z - Math.sin(laeufer.gier) * Math.sin(g) * 0.01);
  kamera.rotation.set(laeufer.nick, laeufer.gier, 0); lampenWaehlen(laeufer.ort());
}
let zuletzt = performance.now(), glatt = 16.7, bilder = 0, uhr = 0;
function bild() {
  const jetzt = performance.now(), dt = Math.min(0.1, (jetzt - zuletzt) / 1000); zuletzt = jetzt; glatt += (dt * 1000 - glatt) * 0.05; uhr += dt;
  if (laeuft) laeufer.schritt(dt, eingabe());
  tuerenBewegen(dt); if (!window.BU?.ohneFlackern) flackern(uhr); ton.bild(dt, laeufer, laeuft);
  if (bilder % 10 === 0) { const t = laeuft ? tuerNah() : null; el('hinweis').textContent = t ? (t.ziel < 0.5 ? 'E  Tür öffnen' : 'E  Tür schließen') : ''; }
  kameraSetzen(); pipeline.render();
  if (bilder++ % 15 === 0 && messen) el('info').textContent = `${(1000 / glatt).toFixed(0)} Bilder/s  ${glatt.toFixed(1)} ms   ${renderer.domElement.width} x ${renderer.domElement.height}   ${dreiecke.toLocaleString('de-DE')} Dreiecke\n${titel[laeufer.ort()] || '?'}   x ${laeufer.x.toFixed(1)}  z ${laeufer.z.toFixed(1)}${laeufer.beruehrt ? '   berührt: ' + laeufer.beruehrt : ''}`;
}
kameraSetzen(); renderer.setAnimationLoop(bild);
el('meldung').textContent = 'Klicken zum Betreten';

// Hilfen zum Prüfen (Browser-Konsole)
window.BU = {
  dunst, spiegel, laeufer, kamera, szene, renderer, pipeline, materialien, helligkeit, belichtung, linse, flacker, schein, kontakt, staub, licht, ton, tasten, dreiecke, groesse, spielen, TUEREN, tuerBedienen, tuerNah,
  ohneMenue: () => el('start').classList.add('aus'),
  sicht(x, z, gier = 0, nick = 0) { Object.assign(laeufer, { x, z, gier, nick, vx: 0, vz: 0 }); kameraSetzen(); },
  stand: () => ({ x: +laeufer.x.toFixed(2), z: +laeufer.z.toFixed(2), gier: +laeufer.gier.toFixed(2), ort: laeufer.ort(), beruehrt: laeufer.beruehrt, weg: +laeufer.weg.toFixed(2) }),
  // Zeit je Bild in ms: zeichnet n Bilder und wartet jedes Mal, bis die Grafikkarte fertig ist
  async zeit(n = 60) { const g = renderer.backend.device; for (let i = 0; i < 5; i++) { pipeline.render(); await g.queue.onSubmittedWorkDone(); } const t = performance.now(); for (let i = 0; i < n; i++) { pipeline.render(); await g.queue.onSubmittedWorkDone(); } return +((performance.now() - t) / n).toFixed(2); },
};
