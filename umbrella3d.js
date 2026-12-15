// "One Motor, Two Motions" explainer: a full-screen CAD walkthrough of the umbrella drive.
// Opened from the project card (app.js dispatches an "open3d" event; projects3d.js imports this module).
// Kinematics follow the design report: housing + handle fixed; LIFT = selector -> worm -> racks, inner + outer
// tubes rise 245 mm; OPEN = selector -> 19T sun -> 21T planets on pins fixed in the inner tube -> 61T ring + outer tube.
import * as THREE from 'three';
import { createStudio, loadModel, finishModel } from './cad3d.js';

const MODEL_URL = 'media/3d/umbrella.glb';
const STROKE = 245;            // mm
const LEAD = 5.03;             // mm of rack travel per worm revolution (2-start, m0.8)
const SHIFT = 3;               // mm of selector travel either side of neutral
const Z_SUN = 19, Z_PLANET = 21, Z_RING = 61;

// part groups (node names come from the CAD)
const G = {
  lift: /^(Outer_Tube|Inner_Tube|rack_|Top_cover|684ZZ|bearing_6711|snap_ring|Bottom_end|2705T91|ring_gear#2|planet_gear|B678ZZ|18-8_Stainless|Washer_planet|Key#|CF_Tube)/,
  ringTurns: /^(Outer_Tube|ring_gear#2|Top_cover|Bottom_end_seat|Bottom_end_cap)/,
  planets: /^planet_gear/,
  sun: /^(secondary_gear|Circlip_rod_secondary|Bushing_rod_12mm)/,
  worm: /^(worm_m0p8|Spacer_worm_rod)/,
  drive: /^Drive_Tube/,
  selector: /^(selector_dog_clutch|shift_fork)/,
  selectorSpins: /^selector_dog_clutch/,
  rotor: /^(rotor_hub|RI30_rotor|encoder_magnet|pinion_shaft_sun)/,
  cut: /^(Outer_Tube|Inner_Tube|Housing|Top_cover|Bottom_end|bearing_6711|snap_ring|ring_gear#2|Drive_Tube|handle_half|electronics_cap|motor_can|gearbox_cap|rear_bearing_plate|2705T91)/,
};

const FINISH = [
  [/handle_half|^Housing|electronics_cap/i, { metalness: 0, roughness: 0.58, clearcoat: 0.15, clearcoatRoughness: 0.5, color: 0x1f2024 }],   // matte printed shells
  [/screw|bearing|B678|B6700|684ZZ|6711|snap|circlip|Circlip|washer|Washer|spacer|Spacer|eclip|dowel|_pin|fork|brg|pinion|rotor|magnet|wave|ring_gear|Drive_Tube|RI30_stator/i,
                         { metalness: 1, roughness: 0.27 }],
  [/worm|rack/i,         { metalness: 1, roughness: 0.3 }],                                   // brass
  [/planet_gear|secondary_gear/i, { metalness: 1, roughness: 0.28 }],                         // gold-toned steel
  [/selector/i,          { metalness: 1, roughness: 0.22 }],                                  // 17-4PH
  [/Outer_Tube/i,        { metalness: 0.45, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.12 }],   // crimson anodised
  [/Inner_Tube|Top_cover|Bottom_end|bearingholder|motor_can|gearbox_cap|rear_bearing/i, { metalness: 0.6, roughness: 0.38 }],
  [/CF_Tube/i,           { metalness: 0.2, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1 }],
  [/RI30_windings/i,     { metalness: 1, roughness: 0.35 }],
  [/moteus|BMS/i,        { metalness: 0.1, roughness: 0.5 }],
  [/Key|Bushing_rod/i,   { metalness: 0, roughness: 0.6 }],
];

// timeline (seconds). Each step: when it starts, what it says.
export const STEPS = [
  { t: 0,  title: 'One motor, two motions', text: 'A single frameless BLDC in the handle drives two outputs: a telescoping lift, and a rotary output for a future rotating canopy.' },
  { t: 5,  title: 'Inside the drive', text: 'The handle holds the battery, moteus-c1 controller, RI30 motor and a 5:1 planetary that spins the hollow drive tube. The clutch stack sits near the top, in a fixed slotted housing.' },
  { t: 9,  title: 'The selector', text: 'A steel dog clutch keyed to the drive tube. Two opposed solenoids shift it at zero torque and a ball detent holds it: one way couples the worm, the other the sun gear.' },
  { t: 12, title: 'Lift mode', text: 'Selector → two-start worm → two brass racks on the inner tube. Both tubes rise together, 245 mm in 3.7 s. The worm is self-locking (3.8° lead below the 5.7° friction angle), so it holds height with zero power.' },
  { t: 19, title: 'Open mode', text: 'At full height the planets reach the sun. Selector → 19-tooth sun → 21-tooth planets on pins held by the keyed inner tube → the 61-tooth ring turns the outer tube at 3.21:1.' },
  { t: 26, title: 'Back down', text: 'Shift back to the worm and reverse the motor to retract.' },
];
const T_END = 31;

const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const seg = (t, a, b) => ease((t - a) / (b - a));

// every animated quantity as a function of time
function stateAt(t) {
  const cut = seg(t, 5, 8) - seg(t, 28, 30.5);
  const shift = seg(t, 9, 11) - 2 * seg(t, 18.6, 19.6) + 2 * seg(t, 25.6, 26.4) - seg(t, 29, 30);
  const lift = STROKE * (seg(t, 12, 18) - seg(t, 26.6, 29));
  const sunTurns = (Z_RING / Z_SUN) * seg(t, 20, 25);           // ring makes one full turn
  // swing in from a three-quarter view, sway gently while cut open, swing back so the loop is seamless
  const yaw = -24 * (1 - seg(t, 0, 5)) + 6 * Math.sin((t - 8) * 0.35) * cut - 24 * seg(t, 29, 31);
  // camera closes in on the clutch stack for the selector and open-mode steps
  const zSel = seg(t, 8.6, 9.8) - seg(t, 11.4, 12.4), zOpen = seg(t, 19, 20.2) - seg(t, 25, 26);
  const focus = Math.max(zSel, zOpen), focusY = zOpen > zSel ? 286 : 300, zoom = zOpen > zSel ? 2.8 : 2.9;
  return { cut, shift, lift, sunTurns, yaw: yaw * (1 - focus), pitch: 14 - 4 * cut, focus, focusY, zoom };
}

async function createUmbrellaViewer(host) {
  const studio = createStudio(host, { fov: 22 });
  const { renderer, scene, camera, floor, aimLights } = studio;
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1);   // keeps z <= constant (world)

  const model = await loadModel(MODEL_URL);
  finishModel(model, FINISH, { clip: (name) => (G.cut.test(name) ? [clipPlane] : undefined) });

  // measure parts in CAD space (mm-scaled metres, umbrella axis = +Y) before orienting the model
  model.updateMatrixWorld(true);
  const nodes = model.children.map((n) => {
    const b = new THREE.Box3().setFromObject(n), c = b.getCenter(new THREE.Vector3());
    const is = (re) => re.test(n.name);
    return { n, home: n.position.clone(), q0: n.quaternion.clone(), c,
      lift: is(G.lift), ring: is(G.ringTurns), planet: is(G.planets), sun: is(G.sun), worm: is(G.worm),
      drive: is(G.drive), sel: is(G.selector), selSpin: is(G.selectorSpins), rotor: is(G.rotor) };
  });

  // wide screens: lay the umbrella on its side (handle left); portrait screens: stand it upright
  const r0 = host.getBoundingClientRect(), upright = r0.width < r0.height;
  const orient = new THREE.Group(); orient.add(model); orient.rotation.z = upright ? 0 : -Math.PI / 2;
  const pivot = new THREE.Group(); pivot.add(orient); scene.add(pivot);

  const Y = new THREE.Vector3(0, 1, 0), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3();
  const spin = (o, angle, cx, cz, dy = 0) => {          // rotate about a line parallel to the axis through (cx, cz), then lift
    tmpQ.setFromAxisAngle(Y, angle);
    tmpV.copy(o.home).sub(new THREE.Vector3(cx, 0, cz)).applyQuaternion(tmpQ).add(new THREE.Vector3(cx, dy, cz));
    o.n.position.copy(tmpV); o.n.quaternion.copy(tmpQ).multiply(o.q0);
  };

  const pose = (s) => {
    const mm = 0.001, dy = s.lift * mm;
    const wormAng = (s.lift / LEAD) * 2 * Math.PI;       // worm turns exactly as much as the racks travel
    const sunAng = s.sunTurns * 2 * Math.PI;
    const driveAng = wormAng + sunAng;
    const ringAng = -sunAng * Z_SUN / Z_RING, planetAng = -sunAng * Z_SUN / Z_PLANET;
    for (const o of nodes) {
      if (o.planet) spin(o, planetAng, o.c.x, o.c.z, dy);
      else if (o.ring) spin(o, ringAng, 0, 0, dy);
      else if (o.lift) spin(o, 0, 0, 0, dy);
      else if (o.sun) spin(o, sunAng, 0, 0);
      else if (o.worm) spin(o, wormAng, 0, 0);
      else if (o.drive) spin(o, driveAng, 0, 0);
      else if (o.selSpin) spin(o, driveAng, 0, 0, s.shift * SHIFT * mm);
      else if (o.sel) spin(o, 0, 0, 0, s.shift * SHIFT * mm);
      else if (o.rotor) spin(o, driveAng * 5, 0, 0);
    }
  };

  // frame once, around retracted + fully extended, so the camera never pumps
  pose({ lift: STROKE, shift: 0, sunTurns: 0 }); scene.updateMatrixWorld(true);
  const boxUp = new THREE.Box3().setFromObject(orient);
  pose({ lift: 0, shift: 0, sunTurns: 0 }); scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(orient).union(boxUp);
  const ctr = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  orient.position.set(-ctr.x, -box.min.y, -ctr.z);       // floor at y = 0, centred on the turn axis
  const radius = size.length() / 2;

  const render = (s) => {
    pose(s);
    const yaw = THREE.MathUtils.degToRad(s.yaw);
    pivot.rotation.y = yaw;
    // the cut turns with the model: it always slices the half nearest the model's front, swept in from outside
    clipPlane.normal.set(0, 0, -1).applyAxisAngle(Y, yaw);
    clipPlane.constant = THREE.MathUtils.lerp(0.06, 0.0, s.cut);
    const vfov = THREE.MathUtils.degToRad(camera.fov) / 2, hfov = Math.atan(Math.tan(vfov) * camera.aspect);
    // portrait: keep the model in the top ~62% of the screen, clear of the caption card
    const frac = upright ? 0.62 : 1;
    const dist = Math.max((size.x / 2) / Math.tan(hfov), (size.y / 2) / Math.tan(vfov) / frac) * 1.08 + size.z / 2;
    const p = THREE.MathUtils.degToRad(s.pitch);
    // look at the whole drive, or close in on a point on its axis (CAD Y in mm)
    scene.updateMatrixWorld(true);
    const full = new THREE.Vector3(0, upright ? size.y / 2 - (1 - frac) * dist * Math.tan(vfov) : size.y * 0.42, 0);
    const near = model.localToWorld(new THREE.Vector3(0, (s.focusY ?? 0) * 0.001, 0));
    const f = s.focus ?? 0, look = full.lerp(near, f);
    const d = dist / THREE.MathUtils.lerp(1, s.zoom ?? 1, f);
    camera.position.set(look.x, look.y + d * Math.sin(p), look.z + d * Math.cos(p));
    camera.lookAt(look);
    aimLights(radius);
    renderer.render(scene, camera);
  };
  return { render, resize: studio.resize, dispose: studio.dispose };
}

// ---------- full-screen explainer UI ----------
let open = null;
// for testing and deep links: jump the open walkthrough to time t (seconds) and pause it
export function seek(t) { open?.seek(t); }
export async function openUmbrella() {
  if (open) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ui = document.createElement('div');
  ui.className = 'explainer';
  ui.setAttribute('role', 'dialog'); ui.setAttribute('aria-modal', 'true'); ui.setAttribute('aria-label', 'One Motor, Two Motions: 3D walkthrough');
  ui.innerHTML = `
    <div class="explainer__view" id="umbView"><p class="explainer__loading">Loading CAD…</p></div>
    <header class="explainer__top">
      <div><b>One Motor, Two Motions</b><span>CAD animation · proof of concept, still in progress · designed, not yet built</span></div>
      <button type="button" class="explainer__close" aria-label="Close">✕</button>
    </header>
    <div class="explainer__card" aria-live="polite"><p class="explainer__step"></p><h3></h3><p class="explainer__text"></p></div>
    <nav class="explainer__steps">
      <button type="button" class="explainer__play" aria-label="Pause">❚❚</button>
      ${STEPS.map((s, i) => `<button type="button" data-i="${i}"><i></i><span>${s.title}</span></button>`).join('')}
    </nav>`;
  document.body.appendChild(ui);
  document.body.classList.add('has-explainer');
  const $ = (q) => ui.querySelector(q);
  const stepBtns = [...ui.querySelectorAll('.explainer__steps [data-i]')];

  let viewer, t = 0, playing = !reduced, last = performance.now(), raf = 0, shown = -1;
  const close = () => {
    cancelAnimationFrame(raf); viewer?.dispose(); ui.remove(); document.body.classList.remove('has-explainer');
    removeEventListener('keydown', onKey); open = null;
  };
  const onKey = (e) => {
    if (e.key === 'Escape') close();
    if (e.key === ' ') { e.preventDefault(); setPlaying(!playing); }
    if (e.key === 'ArrowRight') jump(Math.min(cur() + 1, STEPS.length - 1));
    if (e.key === 'ArrowLeft') jump(Math.max(cur() - 1, 0));
  };
  const cur = () => STEPS.reduce((k, s, i) => (t >= s.t ? i : k), 0);
  const setPlaying = (p) => { playing = p; $('.explainer__play').textContent = p ? '❚❚' : '▶'; $('.explainer__play').setAttribute('aria-label', p ? 'Pause' : 'Play'); };
  // a jump lands just after the step's opening motion when motion is reduced, so the still pose shows it
  const jump = (i) => { t = reduced ? Math.min((STEPS[i + 1]?.t ?? T_END) - 0.01, STEPS[i].t + 6.5) : STEPS[i].t; };
  $('.explainer__close').addEventListener('click', close);
  $('.explainer__play').addEventListener('click', () => setPlaying(!playing));
  stepBtns.forEach((b) => b.addEventListener('click', () => jump(+b.dataset.i)));
  addEventListener('keydown', onKey);
  open = { close, seek: (s) => { t = s; setPlaying(false); } };

  try {
    viewer = await createUmbrellaViewer($('#umbView'));
  } catch (err) {
    $('.explainer__loading').textContent = '3D view is not available on this device.';
    console.warn(err);
    return;
  }
  $('.explainer__loading').remove();
  new ResizeObserver(() => viewer.resize()).observe($('#umbView'));
  if (reduced) jump(0);

  const frame = (now) => {
    const dt = Math.min((now - last) / 1000, 0.1); last = now;
    if (playing) t = (t + dt) % T_END;
    const i = cur();
    if (i !== shown) {
      shown = i;
      $('.explainer__step').textContent = `${String(i + 1).padStart(2, '0')} / ${String(STEPS.length).padStart(2, '0')}`;
      $('.explainer__card h3').textContent = STEPS[i].title;
      $('.explainer__text').textContent = STEPS[i].text;
      stepBtns.forEach((b, j) => b.classList.toggle('is-now', j === i));
    }
    const next = STEPS[i + 1]?.t ?? T_END;
    stepBtns[i].style.setProperty('--p', ((t - STEPS[i].t) / (next - STEPS[i].t)).toFixed(3));
    viewer.render(stateAt(t));
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
}
