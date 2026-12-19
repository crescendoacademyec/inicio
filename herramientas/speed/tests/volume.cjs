const assert = require('node:assert/strict');
const vm = require('node:vm');
const html = require('node:fs').readFileSync(__dirname + '/../index.html', 'utf8');
for (const [, code] of html.replace(/<!--[\s\S]*?-->/g, "").matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(code);

const handlers = {};
let saved;
const context = {
    volumeSlider: { value: '0', addEventListener(name, fn) { handlers[name] = fn; } },
    volumeValue: {}, playbackGain: null, fallbackMedia: {}, loopActive: false,
    audioCtx: {
        currentTime: 5, destination: {},
        createDynamicsCompressor: () => ({
            threshold: {}, knee: {}, ratio: {}, attack: {}, release: {},
            connect(node) { assert.equal(node, context.audioCtx.destination); }
        }),
        createGain: () => ({
            context: context.audioCtx,
            gain: { setTargetAtTime(value) { this.value = value; } },
            connect(node) { assert.ok(node.threshold); }
        }),
        createBufferSource: () => ({
            playbackRate: {}, detune: {},
            connect(node) { assert.equal(node, context.playbackGain); }
        })
    },
    PREF_KEY: 'test', tempoSlider: { value: '80' }, pitchSlider: { value: '0' },
    localStorage: { setItem(key, data) { saved = JSON.parse(data); } }
};
context.window = context;
context.document = {addEventListener() {}};
vm.runInNewContext(require('node:fs').readFileSync(__dirname + '/../../../shared/volume-meter.js','utf8'),context);
vm.runInNewContext(html.slice(html.indexOf('let mediaInput=null;'), html.indexOf('function updateTempo(')) +
    html.slice(html.indexOf('function createSource('), html.indexOf('async function startPlayback(')), context);
context.createSource({});
const gain = context.playbackGain;
assert.equal(gain.gain.value, 1);
for (const [value, level, label] of [['12',10**.6,'+12.0 dB'], ['-6',10**(-.3),'-6.0 dB'], ['-60',0,'−∞ dB']]) {
    context.volumeSlider.value = value;
    handlers.input();
    assert.equal(context.fallbackMedia.volume, Math.min(1,level));
    assert.equal(gain.gain.value, level);
    assert.equal(context.volumeValue.textContent, label);
}
handlers.change();
assert.equal(saved.volume, '-60');
context.createSource({});
assert.equal(context.playbackGain, gain);
assert.equal(gain.gain.value, 0);
console.log('PASS: Speed volume, mute, preferences and source replacement');
