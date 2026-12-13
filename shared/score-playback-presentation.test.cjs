const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

function setup() {
  const element = () => ({
    style: {}, children: [], isConnected: true,
    appendChild(child) { this.children.push(child); },
    replaceChildren(...children) { this.children = children; },
    setAttribute() {}
  });
  const document = { createElement: element, head: element(), body: element() };
  const frames = new Map();
  let id = 0;
  const window = {};
  const sandbox = {
    document, window, getComputedStyle: () => ({ position: 'relative' }), performance: { now: () => 0 },
    requestAnimationFrame: callback => { frames.set(++id, callback); return id; },
    cancelAnimationFrame: id => frames.delete(id)
  };
  vm.runInNewContext(fs.readFileSync(`${__dirname}/score-playback-presentation.js`, 'utf8'), sandbox);
  function frame(now) {
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach(callback => callback(now));
  }
  return { element, frame, document, presentation: window.CrescendoScorePresentation };
}

test('following a new staff system scrolls the score reader and stops once it is visible', () => {
  const { presentation, element } = setup();
  const host = Object.assign(element(), { clientWidth: 550, clientHeight: 200, scrollHeight: 1000, scrollWidth: 550, scrollTop: 0, scrollLeft: 0 });
  host.getBoundingClientRect = () => ({ top: 100 });
  host.parentElement = { querySelector: () => ({ offsetHeight: 40, getBoundingClientRect: () => ({ bottom: 145 }) }) };
  const steps = [100, 100, 400, 400].map((top, index) => ({ top, height: 50, left: 40 + (index % 2) * 50, width: 20 }));
  presentation.setSteps(host, steps);
  assert.equal(host.children[0].children[0].hidden, true);
  presentation.startStep(host, 0, .5);
  assert.equal(host.scrollTop, 0);
  presentation.startStep(host, 2, .5);
  assert.equal(host.scrollTop, 343);
  host.scrollTop = 320;
  presentation.startStep(host, 3, .5);
  assert.equal(host.scrollTop, 320);
  presentation.showStep(host, 0);
  assert.equal(host.scrollTop, 43);
});

test('the count uses the sound output clock and passes one deadline into playback', () => {
  const { presentation, frame, document } = setup();
  let output = 3.5;
  const audio = { state: 'running', currentTime: 4, getOutputTimestamp: () => ({ contextTime: output, performanceTime: 100 }) };
  const beats = [];
  const clicks = [];
  const starts = [];
  const timing = presentation.countInTiming({ CurrentMeasure: { ActiveTimeSignature: { Numerator: 6, Denominator: 8 } } }, 120, 'auto');
  assert.equal(timing.pulses, 2);
  assert.equal(timing.secondsPerPulse, .75);
  let cancelled = 0;
  presentation.runCountIn({ context: audio, bars: 1, timing,
    click: (time, accent) => { clicks.push([time, accent]); return { stop: () => { cancelled++; } }; },
    onBeat: beat => beats.push(beat), onDone: (at, passed) => starts.push([at, passed]) });
  assert.deepEqual(clicks, [[4.08, true], [4.83, false]]);

  audio.currentTime = 4.22;
  output = 4.07;
  frame(100);
  assert.deepEqual(beats, []);
  output = 4.09;
  frame(100);
  assert.deepEqual(beats, [1]);
  audio.currentTime = 5.58;
  output = 4.84;
  frame(100);
  assert.deepEqual(beats, [1, 2]);
  assert.deepEqual(starts, [[5.58, timing]]);
  output = 5.6;
  frame(100);
  assert.equal(document.body.children[0].hidden, true);
  assert.equal(cancelled, 2);
});

test('visual cues skip rests and anticipate the next event in the active loop', () => {
  const { presentation } = setup();
  const steps = [[60], [], [62], [64]].map(midis => ({ midis }));
  assert.equal(presentation.nextPlayedStep(steps, 0, null, null), 2);
  assert.equal(presentation.nextPlayedStep(steps, 2, 0, 2), 0);
  assert.equal(presentation.nextPlayedStep(steps, 3, null, null), -1);
});
