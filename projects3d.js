// Projects section: the lab actuator CAD turns and explodes in a loop as you scroll through the projects.
// It renders only when something changed (scroll, drag, resize) and only while the section is on screen.
import { createCadViewer } from './cad3d.js';

const host = document.getElementById('cadView');
const section = document.getElementById('projects');
const THREE_DEG = Math.PI / 180;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// One loop = CYCLE projects: assembled -> fully exploded -> assembled while the model makes a full turn.
// It repeats seamlessly, so adding projects in data.js just adds more loops; nothing here needs changing.
const CYCLE = 4;
const poseAt = (pos, dragYaw) => {
  if (reduced) return { e: 0.55, yaw: 300 + dragYaw, pitch: 18, zoom: 0.85 };
  const t = pos / CYCLE;                                   // loop phase, continuous
  const e = Math.sin(Math.PI * t) ** 2, yaw = 300 + 360 * t + dragYaw;
  // end-on views look smaller than side views: zoom in a little when looking down the shaft
  const endOn = Math.abs(Math.cos(THREE_DEG * (yaw - 210)));
  return { e, yaw, pitch: 16 + 6 * Math.sin(2 * Math.PI * t), zoom: 0.8 + 0.6 * endOn * e };
};

async function start() {
  let viewer;
  try {
    viewer = await createCadViewer(host, { url: 'media/3d/lab3_actuator.glb' });
  } catch (err) {
    console.warn('3D view unavailable, keeping the still image', err);
    return;
  }
  host.classList.add('is-ready');

  let dragYaw = 0, dirty = true, visible = true, lastKey = '';
  new ResizeObserver(() => { viewer.resize(); dirty = true; }).observe(host);
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(host);

  // mouse drag adds a turn on top of the scroll pose (touch keeps scrolling the page)
  let dragX = null;
  host.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { dragX = e.clientX; host.setPointerCapture(e.pointerId); host.classList.add('is-drag'); } });
  host.addEventListener('pointermove', (e) => { if (dragX !== null) { dragYaw += (e.clientX - dragX) * 0.45; dragX = e.clientX; dirty = true; } });
  const endDrag = () => { dragX = null; host.classList.remove('is-drag'); };
  host.addEventListener('pointerup', endDrag); host.addEventListener('pointercancel', endDrag);

  const frame = () => {
    const p = Math.max(window.projectPos || 0, 0);
    const key = p.toFixed(4) + '|' + dragYaw.toFixed(2);
    if (visible && (dirty || key !== lastKey)) { viewer.render(poseAt(p, dragYaw)); lastKey = key; dirty = false; }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// load three.js and the model only when the visitor gets near the Projects section
if (host && section) {
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { io.disconnect(); start(); }
  }, { rootMargin: '120% 0px' });
  io.observe(section);
}

// "View in 3D" on a project card: load the explainer only when asked for
addEventListener('open3d', async (e) => {
  if (e.detail === 'umbrella') (await import('./umbrella3d.js')).openUmbrella();
  if (e.detail === 'actuator') (await import('./actuator3d.js')).openActuator();
});
