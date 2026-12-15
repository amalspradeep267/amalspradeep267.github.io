// CAD viewers: studio lighting, materials and the lab actuator's turntable + staged explode.
// Used by the Projects section (projects3d.js), the umbrella explainer (umbrella3d.js) and tools/preview_3d.html.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Explode stages for the lab actuator: [part-name pattern, axial travel in mm].
// The gearbox housing stays on the motor; parts leave through its front opening in assembly order.
export const ACTUATOR_STAGES = [
  [/^Rotor_sun_coupler|^91292A116/, -71],
  [/^SunGear/, -100],
  [/^PlanetCarrierBase|^90265A142/, -142.5],
  [/^PlanetGear|^PlanetBearing|^PTFE/, -177],
  [/^RingGear/, -204],
  [/^PlanetCarrierOutput|^91292A112.*#[123]$/, -224.6],
  [/^Deep_Groove/, -252.3],
  [/^Output_Main|^91292A112.*#[456]$/, -278],
  [/^Housing_Outer_Clamp|^91292A831/, -302],
];

// Finish per part: printed PLA gets a satin clear-coat, hardware gets real metal.
export const ACTUATOR_FINISH = [
  [/screw|bearing|shaft|deep_groove/i, { metalness: 1, roughness: 0.26, color: 0xc9cdd3 }],
  [/ri60/i,        { metalness: 1, roughness: 0.34, color: 0xb87333 }],
  [/magnet|wave/i, { metalness: 1, roughness: 0.3,  color: 0x9aa0a8 }],
  [/ptfe/i,        { metalness: 0, roughness: 0.75, color: 0xf3f1ea }],
  [/acutator_housing/i, { metalness: 0.4, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.12, color: 0xffffff, vertexColors: true, accent: true }],   // crimson case, black fin accents
  [/^stand/i,      { metalness: 0.35, roughness: 0.62, color: 0x2a2c31 }],   // anodised aluminium
];
const PLA = { metalness: 0, roughness: 0.44, clearcoat: 0.4, clearcoatRoughness: 0.28 };
const DARK_PLA = { metalness: 0, roughness: 0.4, clearcoat: 0.65, clearcoatRoughness: 0.22, sheen: 0.4, sheenRoughness: 0.5, sheenColor: 0x6a7080 };

// Crimson body; faces facing along the shaft out on the fins (fin walls, rims) go black.
const CRIMSON = new THREE.Color(0x6e0a1e), ACCENT = new THREE.Color(0x121214);
function paintAccents(geom) {
  geom.computeBoundingBox();
  const bb = geom.boundingBox, cx = (bb.min.x + bb.max.x) / 2, cy = (bb.min.y + bb.max.y) / 2;
  const pos = geom.attributes.position, nor = geom.attributes.normal;
  // fin radius: 90th percentile of radius over surfaces facing outward (ignores the few lug vertices)
  const rad = [];
  for (let i = 0; i < pos.count; i++) if (Math.abs(nor.getZ(i)) < 0.2) rad.push(Math.hypot(pos.getX(i) - cx, pos.getY(i) - cy));
  rad.sort((a, b) => a - b);
  const R = rad[Math.floor(rad.length * 0.9)] || 1;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i) - cx, pos.getY(i) - cy);
    const axial = Math.abs(nor.getZ(i)) > 0.85;
    const c = axial && r > R * 0.8 ? ACCENT : CRIMSON;
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geom.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

// ---------- shared building blocks (also used by umbrella3d.js) ----------

// Renderer, studio lights, environment, soft contact-shadow floor. Transparent: the host's CSS gives the backdrop.
export function createStudio(host, { fov = 26 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.localClippingEnabled = true;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 1.0;
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.005, 20);

  // three-point rig, turned with the camera so the model always looks lit
  const rig = new THREE.Group(); scene.add(rig);
  const key = new THREE.DirectionalLight(0xfff4e6, 2.8); key.position.set(-1.2, 2.2, 1.6);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 14; key.shadow.blurSamples = 16; key.shadow.bias = -0.0002;
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.9); fill.position.set(1.8, 0.6, 1.2);
  const rim = new THREE.DirectionalLight(0xffffff, 2.6); rim.position.set(0.4, 1.4, -2.2);
  rig.add(key, fill, rim, key.target);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShadowMaterial({ opacity: 0.45 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const resize = () => {
    const r = host.getBoundingClientRect(), W = Math.max(1, r.width), H = Math.max(1, r.height);
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
  };
  resize();
  // point the lights after the camera has moved; r = model radius for the shadow frustum
  const aimLights = (r) => {
    rig.quaternion.copy(camera.quaternion);
    const sc = key.shadow.camera;
    sc.left = sc.bottom = -r * 1.6; sc.right = sc.top = r * 1.6; sc.near = 0.01; sc.far = 6; sc.updateProjectionMatrix();
    key.position.setLength(2.5); key.target.position.set(0, 0, 0);
  };
  const dispose = () => { renderer.dispose(); renderer.domElement.remove(); };
  return { renderer, scene, camera, rig, key, floor, resize, aimLights, dispose };
}

export async function loadModel(url) {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
  return gltf.scene;
}

// Materials + fine edge lines. finish: [[name regex, material params], ...]; unmatched parts get satin PLA in their CAD colour.
// clip(name) -> array of clipping planes for that part (or undefined).
export function finishModel(model, finish = ACTUATOR_FINISH, { edges = true, clip } = {}) {
  model.traverse((o) => {
    if (!o.isMesh) return;
    const name = o.name || o.parent?.name || '';
    const base = o.material.color.clone();
    const dark = base.getHSL({}).l < 0.08;
    const f = (finish.find(([re]) => re.test(name)) || [null, dark ? { ...DARK_PLA, color: 0x232429 } : { ...PLA, color: base }])[1];
    const { accent, ...mat } = f;
    if (accent) paintAccents(o.geometry);
    const planes = clip?.(name);
    o.material = new THREE.MeshPhysicalMaterial({ ...mat, color: new THREE.Color(mat.color ?? base), sheenColor: new THREE.Color(mat.sheenColor ?? 0),
      side: planes ? THREE.DoubleSide : THREE.FrontSide, clippingPlanes: planes ?? null, clipShadows: !!planes });
    o.castShadow = o.receiveShadow = true;
    if (edges) {
      const lum = o.material.color.getHSL({}).l;
      const line = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 32),
        new THREE.LineBasicMaterial({ color: lum < 0.12 ? 0x4a4d55 : 0x0c0d10, transparent: true, opacity: lum < 0.12 ? 0.55 : 0.35, clippingPlanes: planes ?? null }));
      line.raycast = () => {};
      o.add(line);
    }
  });
}

// ---------- the lab actuator: turntable + staged explode ----------
export async function createCadViewer(host, { url, stages = ACTUATOR_STAGES, edges = true } = {}) {
  const { renderer, scene, camera, floor, resize, aimLights, dispose } = createStudio(host);
  const model = await loadModel(url);
  const pivot = new THREE.Group(); pivot.add(model); scene.add(pivot);
  finishModel(model, ACTUATOR_FINISH, { edges });

  // stage every part; remember its assembled position
  const moving = [];
  for (const node of model.children) {
    const st = stages.find(([re]) => re.test(node.name));
    node.userData.home = node.position.clone();
    if (st) moving.push([node, st[1] / 1000]);
  }
  const pose = (e) => { for (const [n, dz] of moving) n.position.set(n.userData.home.x, n.userData.home.y, n.userData.home.z + dz * e); };

  // framing data for assembled and fully exploded states
  const frame = (e) => { pose(e); model.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(model); return { b, c: b.getCenter(new THREE.Vector3()), r: b.getBoundingSphere(new THREE.Sphere()).radius }; };
  const F0 = frame(0), F1 = frame(1); pose(0);
  const floorY = F0.b.min.y;

  const tmp = new THREE.Vector3();
  // e: explode 0..1, yaw/pitch in degrees (turntable), zoom: 1 = fit
  const render = ({ e = 0, yaw = 0, pitch = 16, zoom = 1 } = {}) => {
    pose(e);
    const c = tmp.copy(F0.c).lerp(F1.c, e);
    model.position.set(-c.x, -floorY, -c.z);          // pivot through the layout centre, floor at y = 0
    pivot.rotation.y = THREE.MathUtils.degToRad(yaw);
    floor.position.y = 0;
    const r = THREE.MathUtils.lerp(F0.r, F1.r, e);
    const fov = THREE.MathUtils.degToRad(camera.fov) / 2;
    const fit = r / Math.sin(Math.min(fov, Math.atan(Math.tan(fov) * camera.aspect))) * 0.92 / zoom;
    const p = THREE.MathUtils.degToRad(pitch), lookY = c.y - floorY;
    camera.position.set(0, lookY + fit * Math.sin(p), fit * Math.cos(p));
    camera.lookAt(0, lookY, 0);
    aimLights(r);
    renderer.render(scene, camera);
  };

  return { render, resize, renderer, dispose };
}
