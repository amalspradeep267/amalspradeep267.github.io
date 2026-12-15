// Full-screen CAD walkthrough player shared by the "View in 3D" explainers (umbrella3d.js, actuator3d.js).
// A walkthrough is a looping timeline of steps; the viewer renders the model for any time t.

let open = null;
// for testing and deep links: jump the open walkthrough to time t (seconds) and pause it
export function seek(t) { open?.seek(t); }

// opts: { title, sub, steps: [{t, title, text}], tEnd, hold (s after a step starts that shows it when motion is reduced),
//         createViewer(host) -> Promise<{ render(t), resize(), dispose() }> }
export async function openExplainer({ title, sub, steps, tEnd, hold = 6.5, createViewer }) {
  if (open) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ui = document.createElement('div');
  ui.className = 'explainer';
  ui.setAttribute('role', 'dialog'); ui.setAttribute('aria-modal', 'true'); ui.setAttribute('aria-label', `${title}: 3D walkthrough`);
  ui.innerHTML = `
    <div class="explainer__view"><p class="explainer__loading">Loading CAD…</p></div>
    <header class="explainer__top">
      <div><b></b><span></span></div>
      <button type="button" class="explainer__close" aria-label="Close">✕</button>
    </header>
    <div class="explainer__card" aria-live="polite"><p class="explainer__step"></p><h3></h3><p class="explainer__text"></p></div>
    <nav class="explainer__steps">
      <button type="button" class="explainer__play" aria-label="Pause">❚❚</button>
      ${steps.map((s, i) => `<button type="button" data-i="${i}"><i></i><span></span></button>`).join('')}
    </nav>`;
  const $ = (q) => ui.querySelector(q);
  $('.explainer__top b').textContent = title;
  $('.explainer__top span').textContent = sub;
  const stepBtns = [...ui.querySelectorAll('.explainer__steps [data-i]')];
  stepBtns.forEach((b, i) => { b.querySelector('span').textContent = steps[i].title; });
  document.body.appendChild(ui);
  document.body.classList.add('has-explainer');

  let viewer, t = 0, playing = !reduced, last = performance.now(), raf = 0, shown = -1, ro;
  const close = () => {
    cancelAnimationFrame(raf); ro?.disconnect(); viewer?.dispose(); ui.remove(); document.body.classList.remove('has-explainer');
    removeEventListener('keydown', onKey); open = null;
  };
  const cur = () => steps.reduce((k, s, i) => (t >= s.t ? i : k), 0);
  const setPlaying = (p) => { playing = p; $('.explainer__play').textContent = p ? '❚❚' : '▶'; $('.explainer__play').setAttribute('aria-label', p ? 'Pause' : 'Play'); };
  // a jump lands just after the step's opening motion when motion is reduced, so the still pose shows it
  const jump = (i) => { t = reduced ? Math.min((steps[i + 1]?.t ?? tEnd) - 0.01, steps[i].t + hold) : steps[i].t; };
  const onKey = (e) => {
    if (e.key === 'Escape') close();
    if (e.key === ' ') { e.preventDefault(); setPlaying(!playing); }
    if (e.key === 'ArrowRight') jump(Math.min(cur() + 1, steps.length - 1));
    if (e.key === 'ArrowLeft') jump(Math.max(cur() - 1, 0));
  };
  $('.explainer__close').addEventListener('click', close);
  $('.explainer__play').addEventListener('click', () => setPlaying(!playing));
  stepBtns.forEach((b) => b.addEventListener('click', () => jump(+b.dataset.i)));
  addEventListener('keydown', onKey);
  open = { close, seek: (s) => { t = s; setPlaying(false); } };

  const view = $('.explainer__view');
  try {
    viewer = await createViewer(view);
  } catch (err) {
    $('.explainer__loading').textContent = '3D view is not available on this device.';
    console.warn(err);
    return;
  }
  if (!open) { viewer.dispose(); return; }        // closed while loading
  $('.explainer__loading').remove();
  ro = new ResizeObserver(() => viewer.resize()); ro.observe(view);
  if (reduced) jump(0);

  const frame = (now) => {
    const dt = Math.min((now - last) / 1000, 0.1); last = now;
    if (playing) t = (t + dt) % tEnd;
    const i = cur();
    if (i !== shown) {
      shown = i;
      $('.explainer__step').textContent = `${String(i + 1).padStart(2, '0')} / ${String(steps.length).padStart(2, '0')}`;
      $('.explainer__card h3').textContent = steps[i].title;
      $('.explainer__text').textContent = steps[i].text;
      stepBtns.forEach((b, j) => b.classList.toggle('is-now', j === i));
    }
    const next = steps[i + 1]?.t ?? tEnd;
    stepBtns[i].style.setProperty('--p', ((t - steps[i].t) / (next - steps[i].t)).toFixed(3));
    viewer.render(t);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
}
