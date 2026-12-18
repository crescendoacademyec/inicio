const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const create = vm.runInNewContext(read('score-transport.js') + '\ncreateScoreTransport');

test('multiple pauses keep the fraction of the step, stop clears it', () => {
  let time = 0;
  const button = { innerHTML: '<svg></svg> Play', setAttribute() {}, addEventListener(_, fn) { this.click = fn; } };
  const control = create(button, () => control.start(), () => control.stop(true), () => time);
  button.click();
  assert.match(button.innerHTML, /Pausa/);
  assert.equal(control.step(2), 0);
  time = 500;
  button.click();
  assert.match(button.innerHTML, /Play/);
  time = 5000;
  assert.equal(control.start(), true);
  assert.equal(control.step(1), .25);
  time += 250;
  button.click();
  button.click();
  assert.equal(control.step(1), .5);
  assert.equal(control.step(1), 0);
  time += 100;
  button.click();
  control.stop();
  assert.equal(control.start(), false);
  assert.equal(control.step(1), 0);
});

for (const app of ['bass-virtual','diapason-virtual','folk-virtual','requinteando','cuerdas-frotadas','piano-virtual','metronomo']) {
  test(app + ' loads one toggle and one stop', () => {
    const dir = '../herramientas/' + app + '/';
    const page = read(dir + 'index.html');
    assert.equal(page.match(/id="(?:scorePlayBtn|scoreReaderPlay)"/g).length, app === 'metronomo' ? 2 : 1);
    assert.match(page, /id="(?:scoreStopBtn|scoreReaderStop)"/);
    assert.doesNotMatch(page, /scorePauseBtn|scoreReaderPause/);
    assert.match(page, /shared\/score-transport.js/);
    const sources = [];
    for(const [,attrs,body] of page.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
      const src = attrs.match(/src="(js\/(?:app|score|tutor|midi|score-visual)\.js)/);
      const code = src ? read(dir + src[1]) : body;
      if (!code.trim() || attrs.includes('type=')) continue;
      new vm.Script(code);
      sources.push(code);
    }
    assert.equal(sources.join('\n').match(/createScoreTransport\(/g).length, 1);
  });
}
