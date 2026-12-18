/* Shared score playhead and count-in UI for instrument score players. */
(function (root) {
  'use strict';

  const mounted = new WeakMap();
  const sourceCreditCleanups = new WeakMap();
  let countdown = null;
  let countIn = null;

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
    line.hidden = true;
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

  function sameSystem(a, b) {
    return a && b && Math.abs(a.top - b.top) < Math.min(a.height, b.height) / 2;
  }

  function reveal(state) {
    const { host, steps, index } = state;
    const step = steps[index];
    if (!step || !host.clientHeight) return;
    const inset = toolbarInset(host);
    const padding = 12;
    if (step.top < host.scrollTop + inset + padding || step.top + step.height > host.scrollTop + host.clientHeight - padding) {
      host.scrollTop = Math.max(0, step.top - inset - padding);
    }
    if (step.left < host.scrollLeft + padding || step.left + step.width > host.scrollLeft + host.clientWidth - padding) {
      host.scrollLeft = Math.max(0, step.left - padding);
    }
  }

  function toolbarInset(host) {
    const toolbar = host.parentElement?.querySelector('#scorePlayControls');
    return toolbar?.offsetHeight ? Math.max(0, toolbar.getBoundingClientRect().bottom - host.getBoundingClientRect().top) : 0;
  }

  function place(state, index, progress = 0) {
    const current = state.steps[Math.max(0, Math.min(state.steps.length - 1, index))];
    if (!current) { state.line.hidden = true; return; }
    const next = state.steps[state.nextIndex];
    const ratio = Math.max(0, Math.min(1, progress));
    // Keep the line in the current system; advance its x position proportionally
    // to musical time and move to the next system on the next note boundary.
    const nextX = sameSystem(current, next) && next.left >= current.left ? next.left : current.left;
    state.line.hidden = false;
    state.line.style.left = `${current.left + (nextX - current.left) * ratio}px`;
    state.line.style.top = `${current.top}px`;
    state.line.style.height = `${Math.max(24, current.height)}px`;
  }

  function startStep(host, index, durationSeconds, nextIndex = index + 1, progress = 0) {
    const state = mount(host);
    if (!state || !state.steps.length) return;
    if (state.cursor?.cursorElement) state.cursor.cursorElement.style.visibility = 'hidden';
    if (state.frame) cancelAnimationFrame(state.frame);
    const previous = state.steps[state.index];
    state.index = Math.max(0, Math.min(state.steps.length - 1, Number(index) || 0));
    state.nextIndex = nextIndex;
    const current = state.steps[state.index];
    if (!state.active || !sameSystem(previous, current) || current.left < previous.left) reveal(state);
    state.duration = Math.max(0.001, Number(durationSeconds) || 0.25) * 1000;
    state.startedAt = performance.now() - progress * state.duration;
    state.active = true;
    place(state, state.index, progress);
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
    reveal(state);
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
    if (countIn) {
      cancelAnimationFrame(countIn.frame);
      countIn.clicks.forEach(click => click.stop());
      countIn = null;
    }
    if (countdown) { countdown.hidden = true; countdown.replaceChildren(); }
  }

  function renderSurface(container) {
    if (!container) return null;
    let surface = container.querySelector(':scope > .crescendo-score-render-surface');
    if (!surface) {
      surface = document.createElement('div');
      surface.className = 'crescendo-score-render-surface';
      container.appendChild(surface);
    }
    return surface;
  }

  function setSourceCredit(container, xml) {
    if (!container) return;
    sourceCreditCleanups.get(container)?.();
    container.querySelectorAll('[data-crescendo-source-credit-overlay="true"]').forEach(node => node.remove());
    container.parentElement?.querySelector('.crescendo-score-source-credit')?.remove();
    container.querySelectorAll('[data-crescendo-source-credit-hidden="true"]').forEach(node => {
      node.style.visibility = '';
      node.removeAttribute('data-crescendo-source-credit-hidden');
    });
    container.querySelector(':scope > .score-document-heading')?.remove();
    if (typeof xml !== 'string' || typeof DOMParser === 'undefined') return;
    let title = '', creators = [];
    try {
      const doc = new DOMParser().parseFromString(xml, 'application/xml');
      title = doc.querySelector('work > work-title, movement-title')?.textContent?.trim() || '';
      if (doc.querySelector('parsererror')) return;
      creators = root.CrescendoScoreHeading?.fromXml(doc) || [...doc.querySelectorAll('identification > creator')].map(node => ({
        type: node.getAttribute('type') || 'composer', name: node.textContent
      }));
    } catch (_) { return; }

    if (root.CrescendoScoreHeading) {
      root.CrescendoScoreHeading.update(container, { title, creators, showCreatorRoles: false });
    } else {
      const heading = document.createElement('header');
      heading.className = 'score-document-heading';
      const titleNode = document.createElement('h2');
      titleNode.textContent = title || 'Partitura sin título';
      heading.appendChild(titleNode);
      creators.forEach(creator => {
        if (!String(creator.name || '').trim()) return;
        const line = document.createElement('p');
        line.textContent = String(creator.name).trim();
        heading.appendChild(line);
      });
      container.prepend(heading);
    }
    container.style.setProperty('--score-heading-top', `${Math.max(56, toolbarInset(container) + 9)}px`);
    const surface = renderSurface(container);
    const creditNames = new Set(creators.map(creator => String(creator.name || '').replace(/\s+/g, ' ').trim()).filter(Boolean));
    const removeRenderedCreditCopies = () => {
      if (!creditNames.size) return;
      surface.querySelectorAll('svg text').forEach(node => {
        if (creditNames.has(node.textContent.replace(/\s+/g, ' ').trim())) node.remove();
      });
    };
    removeRenderedCreditCopies();
    const creditObserver = creditNames.size && typeof MutationObserver === 'function'
      ? new MutationObserver(removeRenderedCreditCopies)
      : null;
    creditObserver?.observe(surface, { childList: true, characterData: true, subtree: true });

    sourceCreditCleanups.set(container, () => {
      creditObserver?.disconnect();
      container.querySelectorAll('[data-crescendo-source-credit-overlay="true"]').forEach(node => node.remove());
      container.querySelector(':scope > .score-document-heading')?.remove();
      container.querySelectorAll('[data-crescendo-source-credit-hidden="true"]').forEach(node => {
        node.style.visibility = '';
        node.removeAttribute('data-crescendo-source-credit-hidden');
      });
    });
  }

  function countInTiming(iterator, tempo, pulse, fallback) {
    const meter = iterator?.CurrentMeasure?.ActiveTimeSignature;
    const numerator = meter?.Numerator;
    const denominator = meter?.Denominator;
    if (!(numerator > 0 && denominator > 0)) return fallback;
    const compound = denominator === 8 && numerator > 3 && numerator % 3 === 0;
    const barQuarters = numerator * 4 / denominator;
    const defaultPulse = compound ? 12 / denominator : 4 / denominator;
    const selectedPulse = { quarter: 1, eighth: .5, dottedQuarter: 1.5 }[pulse] || defaultPulse;
    const quarterLength = Number.isInteger(barQuarters / selectedPulse) ? selectedPulse : defaultPulse;
    return { pulses: Math.round(barQuarters / quarterLength), secondsPerPulse: quarterLength * 60 / tempo };
  }

  function visualMode(button, onChange) {
    button.addEventListener('click', () => {
      const active = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', String(active));
      onChange(active);
    });
    return () => button.getAttribute('aria-pressed') === 'true';
  }

  function nextPlayedStep(steps, current, loopStart, loopEnd) {
    const end = loopEnd ?? steps.length - 1;
    const after = steps.findIndex((step, index) => index > current && index <= end && step.midis?.length);
    if (after >= 0 || loopStart == null) return after;
    return steps.findIndex((step, index) => index >= loopStart && index <= end && step.midis?.length);
  }

  function paintPreview(ctx, x, y, radius, label, samePosition) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius + (samePosition ? 4 : 0), 0, Math.PI * 2);
    ctx.strokeStyle = '#fffaf0';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    if (!samePosition) {
      ctx.fillStyle = '#fffaf0';
      ctx.fill();
      ctx.fillStyle = '#161514';
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(label), x, y);
    }
    ctx.restore();
  }

  function runCountIn({ context, bars, timing, click, onBeat, onDone }) {
    stopCountIn();
    const { pulses, secondsPerPulse } = timing;
    const total = Math.max(0, Math.floor(bars || 0)) * pulses;
    if (!total) { onDone(context.currentTime, timing); return; }
    const overlay = ensureCountdown();
    const start = context.currentTime + .08;
    const end = start + total * secondsPerPulse;
    const session = { frame: 0, clicks: [], started: false };
    countIn = session;
    for (let i = 0; i < total; i++) session.clicks.push(click(start + i * secondsPerPulse, i % pulses === 0));
    let shown = -1;
    function tick(now) {
      if (countIn !== session) return;
      if (context.state !== 'running') { session.frame = requestAnimationFrame(tick); return; }
      if (!session.started && context.currentTime >= end) {
        session.started = true;
        onDone(context.currentTime, timing);
      }
      const stamp = context.getOutputTimestamp?.();
      const audible = stamp?.performanceTime > 0
        ? stamp.contextTime + (now - stamp.performanceTime) / 1000
        : context.currentTime - (context.baseLatency || 0) - (context.outputLatency || 0);
      const i = Math.floor((audible - start) / secondsPerPulse);
      if (i >= total && session.started) { stopCountIn(); return; }
      if (i >= 0 && i < total && i !== shown) {
        shown = i;
        const number = document.createElement('span');
        number.textContent = String((i % pulses) + 1);
        number.style.animationDuration = `${secondsPerPulse * 1000}ms`;
        overlay.replaceChildren(number);
        overlay.hidden = false;
        overlay.setAttribute('aria-label', `Conteo previo: ${i + 1} de ${total}`);
        onBeat?.((i % pulses) + 1);
      }
      if (countIn === session) session.frame = requestAnimationFrame(tick);
    }
    session.frame = requestAnimationFrame(tick);
  }

  const style = document.createElement('style');
  style.textContent = `
    .crescendo-score-follow-layer{position:absolute;inset:0 auto auto 0;z-index:8;pointer-events:none;overflow:visible}
    .crescendo-score-follow-line{position:absolute;width:2.5px;min-height:24px;background:#2f66ff;box-shadow:0 0 5px rgba(47,102,255,.5);border-radius:2px;pointer-events:none}
    .osmd-cursor{visibility:hidden!important}
    #scorePlayControls{z-index:1000!important;isolation:isolate}
    #osmdContainer{position:relative;z-index:0}
    #osmdContainer.visible:has(>.score-document-heading){padding-top:var(--score-heading-top,56px)}
    #osmdContainer>.crescendo-score-render-surface{position:relative;min-width:100%}
    .score-play-controls #scoreZoomInBtn svg,.score-play-controls #scoreZoomOutBtn svg{width:19px;height:19px;margin:-3px;stroke:currentColor;stroke-width:2.5;fill:none;overflow:visible;flex:none}
    .crescendo-score-countdown{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;pointer-events:none;overflow:hidden;background:radial-gradient(circle,rgba(255,253,248,.92) 0,rgba(255,253,248,.54) 88px,rgba(255,253,248,0) 190px)}
    .crescendo-score-countdown[hidden]{display:none}
    .score-feature-button{border:1px solid #888;border-radius:7px;background:#fff8;color:inherit;padding:4px 8px;font:inherit;cursor:pointer;white-space:nowrap}
    .score-feature-button[aria-pressed="true"]{border-color:#23775e;background:#d5f6e9;color:#144b39}
    .crescendo-score-countdown span{font:800 clamp(80px,10vw,124px)/1 system-ui,sans-serif;color:#ad791d;text-shadow:0 2px 1px #fff,0 0 20px #fff;animation:crescendo-score-count-pulse 750ms ease-out both;transform-origin:center}
    @keyframes crescendo-score-count-pulse{0%{opacity:0;transform:scale(.7)}12%{opacity:1;transform:scale(1.08)}28%,70%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.12)}}
    @media(prefers-reduced-motion:reduce){.crescendo-score-countdown span{animation-name:crescendo-score-count-fade}@keyframes crescendo-score-count-fade{0%,100%{opacity:0}12%,75%{opacity:1}}}
  `;
  document.head.appendChild(style);
  root.CrescendoScorePresentation = { mount, setSteps, startStep, showStep, stop, runCountIn, stopCountIn, countInTiming, setSourceCredit, renderSurface, visualMode, nextPlayedStep, paintPreview };
})(window);
