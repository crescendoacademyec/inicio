/* Visual guide driven by the same performed steps as the score player. */
const scorePianoVisual = (() => {
  const canvas = document.getElementById('scorePianoRoll');
  const context = canvas.getContext('2d');
  const keys = document.getElementById('keyboard');
  const layout = canvas.closest('.app-content');
  const modeButton = document.getElementById('scoreVisualModeBtn');
  let timeline = [];
  let starts = [];
  let frame = 0;
  let motion = null;
  let position = 0;
  let lastStep = null;
  let noteMin = Infinity;
  let noteMax = -Infinity;

  const visible = window.CrescendoScorePresentation.visualMode(modeButton, active => {
    modeButton.textContent = active ? 'Modo lectura' : 'Modo visual';
    layout.classList.toggle('is-score-visual', active);
    canvas.hidden = !active;
    resizeKeyboard();
    if (active) refresh();
    else cancelAnimationFrame(frame);
  });

  function setSteps(steps) {
    let offset = 0;
    timeline = [];
    noteMin = Infinity;
    noteMax = -Infinity;
    starts = steps.map((step, index) => {
      step.rollNotes.forEach(note => {
        timeline.push({ ...note, index, start: offset, end: offset + note.duration });
        noteMin = Math.min(noteMin, note.midi);
        noteMax = Math.max(noteMax, note.midi);
      });
      const start = offset;
      offset += step.quarters;
      return start;
    });
    resizeKeyboard();
    reset();
  }

  function rangeFor(base) {
    if (!visible() || (noteMin >= base.min && noteMax <= base.max)) return base;
    return Object.values(RANGES).find(range => range.min <= Math.min(base.min,noteMin)
      && range.max >= Math.max(base.max,noteMax)) || RANGES.pro;
  }

  function resizeKeyboard() {
    const range = rangeFor(RANGES[currentMode]);
    if (range === currentMidiRange) return;
    currentMidiRange = range;
    buildKeyboard(range.min, range.max);
  }

  function draw() {
    if (!visible()) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);

    const horizon = Math.max(4, height / 40);
    const scale = (height - 2) / horizon;
    for (let beat = Math.ceil(position); beat <= position + horizon; beat++) {
      const y = height - (beat - position) * scale;
      context.fillStyle = 'rgba(231,240,246,.12)';
      context.fillRect(0, Math.floor(y), width, 1);
    }
    const style = getComputedStyle(keys);
    const palette = {
      left: style.getPropertyValue('--hand-left-color').trim() || '#8ab5ff',
      right: style.getPropertyValue('--hand-right-color').trim() || '#7ce4c4'
    };
    for (const note of timeline) {
      if (note.start >= position + horizon) break;
      if (note.end <= position || (lastStep != null && note.index > lastStep)) continue;
      if (scoreHandMode.value !== 'both' && scoreHandMode.value !== note.hand) continue;
      const key = keyElByMidi[note.midi];
      if (!key) continue;
      const keyWidth = parseFloat(key.style.width) * width / 100;
      const left = parseFloat(key.style.left) * width / 100;
      const barWidth = Math.max(1, keyWidth * (key.classList.contains('black-key') ? .64 : .77));
      const x = left + (keyWidth - barWidth) / 2;
      const top = Math.max(0, height - (note.end - position) * scale);
      const bottom = Math.min(height, height - (note.start - position) * scale);
      context.fillStyle = palette[note.hand];
      context.globalAlpha = note.start <= position ? 1 : .78;
      context.fillRect(x, top, barWidth, Math.max(2, bottom - top));
    }
    context.globalAlpha = 1;
    context.fillStyle = '#dee9f2';
    context.fillRect(0, height - 2, width, 2);
  }

  function refresh(now = performance.now()) {
    cancelAnimationFrame(frame);
    if (!visible()) return;
    if (motion) {
      const elapsed = Math.max(0, (now - motion.start) / 1000);
      position = motion.offset + Math.min(motion.length, elapsed * motion.tempo / 60);
    }
    draw();
    if (motion) frame = requestAnimationFrame(refresh);
  }

  function showStep(index, tempo, seconds, loopEnd, progress = 0) {
    position = starts[index] ?? 0;
    lastStep = loopEnd;
    motion = seconds > 0 ? { offset: position, start: performance.now() - progress * seconds * 1000, tempo, length: seconds * tempo / 60 } : null;
    refresh();
  }

  function pause() {
    motion = null;
    cancelAnimationFrame(frame);
  }

  function reset() {
    pause();
    position = 0;
    lastStep = null;
    draw();
  }

  new ResizeObserver(draw).observe(canvas);
  scoreHandMode.addEventListener('change', draw);
  return { setSteps, showStep, pause, reset, rangeFor };
})();
