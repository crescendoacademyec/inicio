/* Shared score playhead and count-in UI for instrument score players. */
(function (root) {
  'use strict';

  const mounted = new WeakMap();
  const sourceCreditCleanups = new WeakMap();
  let countdown = null;
  let countdownTimers = [];

  function ensureCountdown() {
    if (countdown?.isConnected) return countdown;
    countdown = document.createElement('div');
    countdown.className = 'crescendo-score-countdown';
    countdown.hidden = true;
    countdown.setAttribute('role', 'status');
    countdown.setAttribute('aria-live', 'polite');
    countdown.setAttribute('aria-atomic', 'true');
    document.body.appendChild(countdown);
    return countdown;
  }

  function mount(host) {
    if (!host) return null;
    let state = mounted.get(host);
    if (state?.layer?.isConnected) return state;
    if (state) mounted.delete(host);
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    const layer = document.createElement('div');
    layer.className = 'crescendo-score-follow-layer';
    layer.setAttribute('aria-hidden', 'true');
    const line = document.createElement('div');
    line.className = 'crescendo-score-follow-line';
    layer.appendChild(line);
    host.appendChild(layer);
    state = { host, layer, line, steps: [], cursor: null, index: 0, startedAt: 0, duration: 0, frame: 0, active: false };
    mounted.set(host, state);
    return state;
  }

  function setSteps(host, steps, cursor) {
    const state = mount(host);
    if (!state) return;
    state.steps = Array.isArray(steps) ? steps : [];
    state.cursor = cursor || state.cursor;
    state.layer.style.width = `${Math.max(host.scrollWidth, host.clientWidth)}px`;
    state.layer.style.height = `${Math.max(host.scrollHeight, host.clientHeight)}px`;
    if (cursor?.cursorElement) cursor.cursorElement.style.visibility = 'hidden';
    if (state.active) place(state, state.index, 0);
  }

  function place(state, index, progress = 0) {
    const current = state.steps[Math.max(0, Math.min(state.steps.length - 1, index))];
    if (!current) { state.line.hidden = true; return; }
    const next = state.steps[Math.min(state.steps.length - 1, index + 1)];
    const ratio = Math.max(0, Math.min(1, progress));
    // Keep the line in the current system; advance its x position proportionally
    // to musical time and move to the next system on the next note boundary.
    const nextX = next && Math.abs(next.top - current.top) < 8 ? next.left : current.left;
    state.line.hidden = false;
    state.line.style.left = `${current.left + (nextX - current.left) * ratio}px`;
    state.line.style.top = `${current.top}px`;
    state.line.style.height = `${Math.max(24, current.height)}px`;
  }

  function startStep(host, index, durationSeconds) {
    const state = mount(host);
    if (!state || !state.steps.length) return;
    if (state.cursor?.cursorElement) state.cursor.cursorElement.style.visibility = 'hidden';
    if (state.frame) cancelAnimationFrame(state.frame);
    state.index = Math.max(0, Math.min(state.steps.length - 1, Number(index) || 0));
    state.startedAt = performance.now();
    state.duration = Math.max(0.001, Number(durationSeconds) || 0.25) * 1000;
    state.active = true;
    const tick = now => {
      if (!state.active) return;
      place(state, state.index, (now - state.startedAt) / state.duration);
      if (state.active) state.frame = requestAnimationFrame(tick);
    };
    state.frame = requestAnimationFrame(tick);
  }

  function showStep(host, index) {
    const state = mount(host);
    if (!state || !state.steps.length) return;
    if (state.cursor?.cursorElement) state.cursor.cursorElement.style.visibility = 'hidden';
    state.active = false;
    if (state.frame) cancelAnimationFrame(state.frame);
    state.index = Math.max(0, Math.min(state.steps.length - 1, Number(index) || 0));
    place(state, state.index, 0);
  }

  function stop(host, hide = true) {
    const state = host && mounted.get(host);
    if (!state) return;
    state.active = false;
    if (state.frame) cancelAnimationFrame(state.frame);
    state.frame = 0;
    if (hide) state.line.hidden = true;
  }

  function stopCountIn() {
    countdownTimers.forEach(clearTimeout);
    countdownTimers = [];
    if (countdown) { countdown.hidden = true; countdown.replaceChildren(); }
  }

  function setSourceCredit(container, xml) {
    if (!container) return;
    sourceCreditCleanups.get(container)?.();
    container.querySelector('.crescendo-score-source-credit')?.remove();
    container.parentElement?.querySelector('.crescendo-score-source-credit')?.remove();
    container.querySelectorAll('[data-crescendo-source-credit-hidden="true"]').forEach(node => {
      node.style.visibility = '';
      node.removeAttribute('data-crescendo-source-credit-hidden');
    });
    if (typeof xml !== 'string' || typeof DOMParser === 'undefined') return;
    let credit = '';
    try {
      const doc = new DOMParser().parseFromString(xml, 'application/xml');
      credit = doc.querySelector('identification > creator')?.textContent?.trim() || '';
      if (!credit || doc.querySelector('parsererror')) return;
    } catch (_) { return; }

    // OSMD replaces its SVG when zoom changes. Hide matching credit nodes after
    // every render, otherwise the fixed HTML credit is accompanied by a fresh
    // copy in the score (often directly on top of the tempo marking).
    const hideRenderedCredits = () => {
      container.querySelectorAll('svg text').forEach(node => {
        if (node.textContent.replace(/\s+/g, ' ').trim() !== credit) return;
        node.style.visibility = 'hidden';
        node.setAttribute('data-crescendo-source-credit-hidden', 'true');
      });
    };
    hideRenderedCredits();
    const observer = typeof MutationObserver === 'function'
      ? new MutationObserver(hideRenderedCredits)
      : null;
    observer?.observe(container, { childList: true, characterData: true, subtree: true });
    const label = document.createElement('div');
    label.className = 'crescendo-score-source-credit';
    label.textContent = credit;
    label.setAttribute('aria-label', `Fuente: ${credit}`);
    // The score container is scrollable. Keep the credit in its stable parent
    // viewport so zoom/reflow and vertical scrolling cannot carry it with the SVG.
    const host = container.parentElement || container;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.appendChild(label);

    sourceCreditCleanups.set(container, () => {
      observer?.disconnect();
      label.remove();
      container.querySelectorAll('[data-crescendo-source-credit-hidden="true"]').forEach(node => {
        node.style.visibility = '';
        node.removeAttribute('data-crescendo-source-credit-hidden');
      });
    });
  }

  function runCountIn(beats, beatsPerBar, beatMs, startAt, onBeat) {
    stopCountIn();
    const total = Math.max(0, Math.floor(Number(beats) || 0));
    const barBeats = Math.max(1, Math.floor(Number(beatsPerBar) || total || 1));
    const interval = Math.max(1, Number(beatMs) || 500);
    if (!total) return;
    const overlay = ensureCountdown();
    const origin = Number.isFinite(startAt) ? startAt : performance.now();
    const schedule = (fn, delay) => countdownTimers.push(setTimeout(fn, Math.max(0, delay)));
    for (let i = 0; i < total; i++) {
      schedule(() => {
        const number = document.createElement('span');
        number.textContent = String((i % barBeats) + 1);
        number.style.animationDuration = `${interval}ms`;
        overlay.replaceChildren(number);
        overlay.hidden = false;
        overlay.setAttribute('aria-label', `Conteo previo: ${i + 1} de ${total}`);
        if (typeof onBeat === 'function') onBeat(i);
      }, origin - performance.now() + i * interval);
    }
    schedule(stopCountIn, origin - performance.now() + total * interval);
  }

  const style = document.createElement('style');
  style.textContent = `
    .crescendo-score-follow-layer{position:absolute;inset:0 auto auto 0;z-index:8;pointer-events:none;overflow:visible}
    .crescendo-score-follow-line{position:absolute;width:2.5px;min-height:24px;background:#2f66ff;box-shadow:0 0 5px rgba(47,102,255,.5);border-radius:2px;pointer-events:none}
    .osmd-cursor{visibility:hidden!important}
    #scorePlayControls{z-index:1000!important;isolation:isolate}
    #osmdContainer{position:relative;z-index:0}
    .crescendo-score-source-credit{position:absolute;top:96px;right:26px;z-index:20;max-width:70%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#161616;background:rgba(255,255,255,.94);padding:1px 3px;border-radius:2px;font:14px/1.2 Georgia,'Times New Roman',serif;pointer-events:none;text-align:right}
    .score-play-controls #scoreZoomInBtn svg,.score-play-controls #scoreZoomOutBtn svg{width:19px;height:19px;margin:-3px;stroke:currentColor;stroke-width:2.5;fill:none;overflow:visible;flex:none}
    .crescendo-score-countdown{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;pointer-events:none;overflow:hidden;background:radial-gradient(circle,rgba(255,253,248,.92) 0,rgba(255,253,248,.54) 88px,rgba(255,253,248,0) 190px)}
    .crescendo-score-countdown[hidden]{display:none}
    .crescendo-score-countdown span{font:800 clamp(80px,10vw,124px)/1 system-ui,sans-serif;color:#ad791d;text-shadow:0 2px 1px #fff,0 0 20px #fff;animation:crescendo-score-count-pulse 750ms ease-out both;transform-origin:center}
    @keyframes crescendo-score-count-pulse{0%{opacity:0;transform:scale(.7)}12%{opacity:1;transform:scale(1.08)}28%,70%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.12)}}
    @media(prefers-reduced-motion:reduce){.crescendo-score-countdown span{animation-name:crescendo-score-count-fade}@keyframes crescendo-score-count-fade{0%,100%{opacity:0}12%,75%{opacity:1}}}
  `;
  document.head.appendChild(style);
  root.CrescendoScorePresentation = { mount, setSteps, startStep, showStep, stop, runCountIn, stopCountIn, setSourceCredit };
})(window);
