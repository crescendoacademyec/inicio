// Preserve the musical fraction of a step across pauses, even if the BPM changes.
function createScoreTransport(button, play, pause, now = () => performance.now()) {
  const original = button.innerHTML;
  const pauseIcon = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>';
  let active = false, paused = false, started = 0, duration = 0, fraction = 0;
  function render() {
    const label = active ? 'Pausar' : paused ? 'Continuar' : 'Reproducir';
    button.title = label + ' partitura';
    button.setAttribute('aria-label', button.title);
    button.innerHTML = active ? (original.includes('<svg')
      ? pauseIcon + (original.includes('Play') ? ' Pausa' : '') : '⏸ Pausa') : original;
  }
  const toggle = () => active ? pause() : play();
  button.addEventListener('click', toggle);
  render();
  return {
    toggle,
    get paused() { return paused; },
    start() {
      active = true;
      render();
      return paused;
    },
    step(seconds) {
      if (!paused) fraction = 0;
      paused = false;
      if (!active) { active = true; render(); }
      duration = seconds * 1000;
      started = now() - fraction * duration;
      return fraction;
    },
    stop(keepPosition = false) {
      paused = keepPosition && active && duration > 0;
      fraction = paused ? Math.max(0, Math.min(1, (now() - started) / duration)) : 0;
      active = false;
      duration = 0;
      render();
    }
  };
}
