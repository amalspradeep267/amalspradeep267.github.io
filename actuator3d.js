// Frameless BLDC actuator + 6:1 planetary stage: full-screen CAD walkthrough, opened from the project card.
// Group lab hardware (built and bench-tested by the team); the planetary gearbox is Amal's design.
// Kinematics: ring gear fixed in the housing; rotor -> coupler -> 20T sun -> three 40T planets -> carrier = output.
// Carrier turns at 1/6 of the sun; each planet turns at -1/4 of the sun (absolute).
import * as THREE from 'three';
import { createStudio, loadModel, finishModel, ACTUATOR_STAGES, ACTUATOR_FINISH } from './cad3d.js';
import { openExplainer } from './explainer.js';
export { seek } from './explainer.js';

const MODEL_URL = 'media/3d/lab3_actuator.glb';
const Z_SUN = 20, Z_PLANET = 40, Z_RING = 100;
const RATIO = 1 + Z_RING / Z_SUN;                       // 6, carrier output with the ring held

const G = {
  rotor: /^(shaft|Encoder_Magnet|Rotor_sun_coupler|91292A116|SunGear)/,
  planets: /^PlanetGear/,
  carrier: /^(PlanetCarrierBase|PlanetCarrierOutput|Output_Main|90265A142|91292A112|PlanetBearing|PTFE)/,
  front: /^(PlanetCarrierOutput|Output_Main|91292A112|Deep_Groove|Housing_Outer_Clamp|91292A831)/,   // faded out to look into the gears
  nocut: /^(Stand)/,
};

export const STEPS = [
  { t: 0,  title: 'Built and tested', text: 'A direct-drive actuator around a CubeMars RI60 frameless motor, with a moteus-c1 controller and a magnetic encoder, and a 6:1 planetary stage on the front. 94.4 mm across. The team printed and bench-tested it; I designed the gearbox.' },
  { t: 5,  title: 'Inside the motor', text: 'The stator (shown as a plain copper ring) is keyed into the printed case. The rotor shaft runs on two bearings: one locates at the output end, the other floats behind a wave-spring preload. That is exact constraint, with a 0.60 mm air gap to protect.' },
  { t: 11, title: 'Assembly order', text: 'The gearbox goes together through the front of the case: coupler, 20-tooth sun, carrier base, three 40-tooth planets on bearings and PTFE washers, the fixed 100-tooth ring, the output carrier, the output bearing, the output flange and the clamp.' },
  { t: 18, title: 'How 6:1 works', text: 'The rotor drives the sun. The ring is held still, so the planets roll around inside it and carry the output with them: 1 + 100/20 = 6 turns of the motor for one of the output. Three planets share the load: 109 N per mesh at the 9.8 N·m peak.' },
  { t: 26, title: 'On the bench', text: 'Measured ratio 5.946 (0.9% under 6:1) and 78% forward efficiency at 1 N·m. It still backdrives at 0.28 N·m. The bare motor reached a 38 Hz torque bandwidth.' },
];
const T_END = 32;

const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const seg = (t, a, b) => ease((t - a) / (b - a));

function stateAt(t) {
  const cut = seg(t, 5, 7) - seg(t, 10.4, 11.6);
  const e = seg(t, 12, 15) - seg(t, 16.4, 18);
  const ex = seg(t, 11, 12.5) - seg(t, 16.8, 18.4);           // swing round to watch the parts come out the front
  const gear = seg(t, 18, 19.5) - seg(t, 25.6, 27.2);         // look into the open gearbox
  const front = seg(t, 18, 19) - seg(t, 25.8, 26.8);
  const bench = seg(t, 26, 27.6) - seg(t, 30.4, 32);          // turn the output toward the viewer while it runs
  // the sun makes 6 turns per loop, so the output makes exactly one and the loop is seamless
  const sunTurns = 1 * seg(t, 6, 10.4) + 4 * seg(t, 19.4, 25.6) + 1 * seg(t, 27, 31.5);
  const yaw = 300 + 12 * Math.sin((2 * Math.PI * t) / T_END) - 22 * cut - 62 * ex - 98 * gear - 70 * bench;
  return { cut, e, front, sunTurns, yaw, pitch: 17 + 5 * cut - 6 * gear, focus: gear, zoom: 1 + 0.1 * cut + 0.6 * gear };
}

async function createActuatorViewer(host) {
  const studio = createStudio(host, { fov: 24 });
  const { renderer, scene, camera, floor, aimLights } = studio;
  const clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1);

  const model = await loadModel(MODEL_URL);
  finishModel(model, ACTUATOR_FINISH, { clip: (name) => (G.nocut.test(name) ? undefined : [clipPlane]) });
  const pivot = new THREE.Group(); pivot.add(model); scene.add(pivot);

  // measure in model space (shaft axis = model Z)
  model.updateMatrixWorld(true);
  const box = (n) => new THREE.Box3().setFromObject(n);
  const byName = (re) => model.children.find((n) => re.test(n.name));
  const sunC = box(byName(/^SunGear/)).getCenter(new THREE.Vector3());
  const ringC = box(byName(/^RingGear/)).getCenter(new THREE.Vector3());
  const AX = sunC.x, AY = sunC.y;
  const nodes = model.children.map((n) => {
    const st = ACTUATOR_STAGES.find(([re]) => re.test(n.name));
    const is = (re) => re.test(n.name);
    const mats = []; n.traverse((o) => { if (o.material) mats.push(o.material); });
    return { n, home: n.position.clone(), q0: n.quaternion.clone(), c: box(n).getCenter(new THREE.Vector3()), dz: st ? st[1] / 1000 : 0,
      rotor: is(G.rotor), planet: is(G.planets), carrier: is(G.carrier), front: is(G.front), mats };
  });

  const Z = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion(), v = new THREE.Vector3(), w = new THREE.Vector3();
  const pose = (s) => {
    const sunAng = s.sunTurns * 2 * Math.PI, carAng = sunAng / RATIO;
    const planetAng = carAng - (Z_SUN / Z_PLANET) * (sunAng - carAng);      // = -sun/4 with the ring held
    for (const o of nodes) {
      const base = v.copy(o.home); base.z += o.dz * s.e;
      let ang = 0;
      if (o.planet) {
        // spin about its own centre, while that centre orbits with the carrier
        q.setFromAxisAngle(Z, planetAng);
        const p = base.sub(w.set(o.c.x, o.c.y, 0)).applyQuaternion(q);
        const cOrb = w.set(o.c.x - AX, o.c.y - AY, 0).applyAxisAngle(Z, carAng);
        o.n.position.set(p.x + cOrb.x + AX, p.y + cOrb.y + AY, p.z);
        o.n.quaternion.copy(q).multiply(o.q0);
      } else {
        if (o.rotor) ang = sunAng; else if (o.carrier) ang = carAng;
        q.setFromAxisAngle(Z, ang);
        base.x -= AX; base.y -= AY; base.applyQuaternion(q); base.x += AX; base.y += AY;
        o.n.position.copy(base); o.n.quaternion.copy(q).multiply(o.q0);
      }
      // fade the front of the gearbox away to look into the mesh
      if (o.front) {
        const a = 1 - s.front;
        o.n.visible = a > 0.01;
        for (const m of o.mats) {
          m.userData.op ??= m.opacity; m.userData.tr ??= m.transparent;
          m.transparent = m.userData.tr || a < 0.999; m.opacity = m.userData.op * a; m.depthWrite = a > 0.5;
        }
      }
    }
  };

  // framing for the assembled and fully exploded states
  const frameAt = (e) => { pose({ e, sunTurns: 0, front: 0 }); model.updateMatrixWorld(true); const b = box(model); return { b, c: b.getCenter(new THREE.Vector3()), r: b.getBoundingSphere(new THREE.Sphere()).radius }; };
  const F0 = frameAt(0), F1 = frameAt(1);
  const floorY = F0.b.min.y;
  const r0 = host.getBoundingClientRect(), portrait = r0.width < r0.height;
  const tmp = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);

  const render = (s) => {
    pose(s);
    const c = tmp.copy(F0.c).lerp(F1.c, s.e);
    model.position.set(-c.x, -floorY, -c.z);
    const yaw = THREE.MathUtils.degToRad(s.yaw);
    pivot.rotation.y = yaw;
    scene.updateMatrixWorld(true);
    // section: keep the half of the model away from the camera (model -X side), swept in from outside
    const axisW = model.localToWorld(new THREE.Vector3(AX, AY, ringC.z));
    clipPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(-1, 0, 0).applyAxisAngle(Y, yaw), axisW);
    clipPlane.constant += THREE.MathUtils.lerp(0.08, 0, s.cut);

    const r = THREE.MathUtils.lerp(F0.r, F1.r, s.e);
    const vfov = THREE.MathUtils.degToRad(camera.fov) / 2;
    const frac = portrait ? 0.5 : 1;                  // portrait: the model gets the band between header and caption card
    const fitAng = Math.min(Math.atan(Math.tan(vfov) * frac), Math.atan(Math.tan(vfov) * camera.aspect));
    const dist = (r / Math.sin(fitAng)) * 0.95;
    const full = new THREE.Vector3(0, c.y - floorY, 0);
    const near = model.localToWorld(new THREE.Vector3(AX, AY, ringC.z));
    const look = full.lerp(near, s.focus);
    const d = dist / s.zoom, p = THREE.MathUtils.degToRad(s.pitch);
    if (portrait) look.y -= 0.14 * d * Math.tan(vfov);   // centre the model ~43% down the screen
    camera.position.set(look.x, look.y + d * Math.sin(p), look.z + d * Math.cos(p));
    camera.lookAt(look);
    floor.position.y = 0;
    aimLights(r);
    renderer.render(scene, camera);
  };
  return { render: (t) => render(stateAt(t)), resize: studio.resize, dispose: studio.dispose };
}

export function openActuator() {
  return openExplainer({
    title: 'Frameless BLDC Actuator & Planetary Stage',
    sub: 'CAD animation · team-built lab hardware, bench-tested · I designed the planetary gearbox',
    steps: STEPS, tEnd: T_END,
    createViewer: createActuatorViewer,
  });
}
