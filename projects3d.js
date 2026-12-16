// Projects section: 3D models on a project's stage. app.js sets window.cadActive to the model id of the
// project on screen ("actuator", "umbrella") or false. Each model loads the first time it is needed, loops
// slowly while its project shows and the stage is on screen, and renders nothing otherwise.
import { createCadViewer } from './cad3d.js';

const section = document.getElementById('projects');
const THREE_DEG = Math.PI / 180;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

const MODELS = {
  // Lab actuator: assembled -> fully exploded -> assembled while it makes a full turn, every 16 s.
  actuator: {
    host: document.getElementById('cadView'),
    load: (host) => createCadViewer(host, { url: 'media/3d/lab3_actuator.glb' }),
    pose: (t, drag) => {
      if (reduced) return { e: 0.55, yaw: 300 + drag, pitch: 18, zoom: 0.85 };
      const u = (t / 16) % 1;
      const e = Math.sin(Math.PI * u) ** 2, yaw = 300 + 360 * u + drag;
      // end-on views look smaller than side views: zoom in a little when looking down the shaft
      const endOn = Math.abs(Math.cos(THREE_DEG * (yaw - 210)));
      return { e, yaw, pitch: 16 + 6 * Math.sin(2 * Math.PI * u), zoom: 0.8 + 0.6 * endOn * e };
    },
  },
  // Umbrella drive, cut open: the tubes telescope up and back down every 12 s while it sways.
  umbrella: {
    host: document.getElementById('umbStage'),
    load: async (host) => {
      const { createUmbrellaViewer, STROKE } = await import('./umbrella3d.js');
      const v = await createUmbrellaViewer(host);
      MODELS.umbrella.stroke = STROKE;
      return v;
    },
    pose: (t, drag) => {
      const u = reduced ? 0.4 : (t / 12) % 1;
      const lift = MODELS.umbrella.stroke * (ease((u - 0.08) / 0.34) - ease((u - 0.58) / 0.34));
      return { cut: 1, shift: 1, lift, sunTurns: 0, yaw: -18 + 14 * Math.sin(2 * Math.PI * u) + drag, pitch: 16,
        // frame on the drive section; a near-square desktop stage can afford to zoom in more than a wide phone one
        focus: 1, focusY: 130, zoom: MODELS.umbrella.host.clientWidth / MODELS.umbrella.host.clientHeight > 1.2 ? 1.18 : 1.45 };
    },
  },
};

function run(id) {
  const m = MODELS[id];
  if (!m.host || m.started) return;
  m.started = true;
  m.load(m.host).then((viewer) => {
    m.host.classList.add('is-ready');
    let drag = 0, dirty = true, visible = true, lastKey = '', t = 0, last = performance.now(), wasActive = false;
    new ResizeObserver(() => { viewer.resize(); dirty = true; }).observe(m.host);
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(m.host);

    // mouse drag adds a turn on top of the loop pose (touch keeps scrolling the page)
    let dragX = null;
    m.host.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { dragX = e.clientX; m.host.setPointerCapture(e.pointerId); m.host.classList.add('is-drag'); } });
    m.host.addEventListener('pointermove', (e) => { if (dragX !== null) { drag += (e.clientX - dragX) * 0.45; dragX = e.clientX; dirty = true; } });
    const endDrag = () => { dragX = null; m.host.classList.remove('is-drag'); };
    m.host.addEventListener('pointerup', endDrag); m.host.addEventListener('pointercancel', endDrag);

    // the loop clock runs only while this model is on screen, so it picks up where it left off
    const frame = (now) => {
      const dt = Math.min((now - last) / 1000, 0.1); last = now;
      const active = visible && window.cadActive === id && !document.hidden;
      if (active) {
        if (!reduced) t += dt;
        const key = (reduced ? 0 : t).toFixed(3) + '|' + drag.toFixed(2);
        if (dirty || !wasActive || key !== lastKey) { viewer.render(m.pose(t, drag)); lastKey = key; dirty = false; }
      }
      wasActive = active;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }).catch((err) => console.warn(`3D view "${id}" unavailable, keeping the still image`, err));
}

// The actuator (project 1) loads when the visitor gets near the Projects section; others when first shown.
if (section) {
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { io.disconnect(); run('actuator'); }
  }, { rootMargin: '120% 0px' });
  io.observe(section);
}
addEventListener('stage3d', (e) => { if (MODELS[e.detail]) run(e.detail); });
(window.stage3dWant || []).forEach((id) => MODELS[id] && run(id));

// "View in 3D" on a project card: load the explainer only when asked for
addEventListener('open3d', async (e) => {
  if (e.detail === 'umbrella') (await import('./umbrella3d.js')).openUmbrella();
  if (e.detail === 'actuator') (await import('./actuator3d.js')).openActuator();
});
