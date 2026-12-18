const assert = require('node:assert/strict');
const vm = require('node:vm');
const html = require('node:fs').readFileSync(__dirname + '/../index.html', 'utf8');
for (const [, code] of html.replace(/<!--[\s\S]*?-->/g, "").matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(code);

const handlers = {};
let saved;
const context = {
    volumeSlider: { value: '35', addEventListener(name, fn) { handlers[name] = fn; } },
    volumeValue: {}, playbackGain: null, fallbackMedia: {}, loopActive: false,
    audioCtx: {
        currentTime: 5, destination: {},
        createGain: () => ({
            gain: { setTargetAtTime(value) { this.value = value; } },
            connect(node) { assert.equal(node, context.audioCtx.destination); }
        }),
        createBufferSource: () => ({
            playbackRate: {}, detune: {},
            connect(node) { assert.equal(node, context.playbackGain); }
        })
    },
    PREF_KEY: 'test', tempoSlider: { value: '80' }, pitchSlider: { value: '0' },
    localStorage: { setItem(key, data) { saved = JSON.parse(data); } }
};
vm.runInNewContext(html.slice(html.indexOf('function playbackLevel('), html.indexOf('function updateTempo(')) +
    html.slice(html.indexOf('function createSource('), html.indexOf('async function startPlayback(')), context);
context.createSource({});
const gain = context.playbackGain;
assert.equal(gain.gain.value, .35);
for (const value of ['100', '53', '0']) {
    context.volumeSlider.value = value;
    handlers.input();
    assert.equal(context.fallbackMedia.volume, value / 100);
    assert.equal(gain.gain.value, value / 100);
    assert.equal(context.volumeValue.textContent, value + '%');
}
handlers.change();
assert.equal(saved.volume, '0');
context.createSource({});
assert.equal(context.playbackGain, gain);
assert.equal(gain.gain.value, 0);
console.log('PASS: Speed volume, mute, preferences and source replacement');
