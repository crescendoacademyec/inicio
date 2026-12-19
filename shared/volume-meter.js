// The slider stores dB. Meter taps never send a second copy to the speakers.
window.CrescendoVolume = (() => {
  const inputs = 'input[data-db]';
  const gain = db => Number(db) <= -60 ? 0 : 10 ** (Math.min(12, Number(db) || 0) / 20);
  const label = db => db <= -60 ? '−∞ dB' : (db > 0 ? '+' : '') + Number(db).toFixed(1) + ' dB';
  const position = db => Math.max(0, Math.min(100, (db + 60) * 100 / 72));
  function paint(el) {
    const db = Number(el.value);
    el.style.setProperty('--selected', position(db)+'%');
    el.title = label(db) + ' · Doble clic para volver a 0 dB';
    el.setAttribute('aria-valuetext', label(db));
    const output = document.getElementById(el.dataset.db);
    if (output) output.textContent = label(db);
  }
  function init(root) {
    if (root.matches?.(inputs)) paint(root);
    root.querySelectorAll?.(inputs).forEach(paint);
  }
  document.addEventListener('DOMContentLoaded', () => {
    init(document);
    new MutationObserver(records => {
      for (const r of records) for (const el of r.addedNodes) if(el.nodeType===1) init(el);
    }).observe(document.body,{subtree:true,childList:true});
  });
  document.addEventListener('input', e => {
    if(e.target.matches(inputs)) document.querySelectorAll(inputs).forEach(paint);
  });
  document.addEventListener('dblclick', e => {
    if(!e.target.matches(inputs))return;
    e.target.value=0;
    for(const type of ['input','change'])e.target.dispatchEvent(new Event(type,{bubbles:true}));
  });
  const taps = new WeakSet();
  function monitor(node, selector = inputs) {
    if(taps.has(node) || !node.context?.createAnalyser)return;
    taps.add(node);
    const ctx=node.context, splitter=ctx.createChannelSplitter(2);
    node.connect(splitter);
    const channels=[0,1].map(index=>{
      const analyser=ctx.createAnalyser();
      analyser.fftSize=2048;
      splitter.connect(analyser,index);
      return analyser;
    });
    const buffer=new Float32Array(2048);
    let peak=0, previous=0;
    function tick(now) {
      if(ctx.state==='closed')return;
      if(now-previous>=30){
        previous=now;
        peak*=.79;
        if(ctx.state==='running')for(const tap of channels){
          tap.getFloatTimeDomainData(buffer);
          for(let i=0;i<buffer.length;i++)peak=Math.max(peak,Math.abs(buffer[i]));
        }
        const lit=position(20*Math.log10(peak));
        document.querySelectorAll(selector).forEach(el=>{
          el.style.setProperty('--played',Math.min(lit,position(Number(el.value)))+'%');
        });
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  function bind(bus,slider,output) {
    const update=()=>bus.gain.setTargetAtTime(gain(slider.value),bus.context.currentTime,.01);
    bus.gain.value=gain(slider.value);
    slider.addEventListener('input',update);
    monitor(output);
  }
  function output(bus, selector) {
    const ctx=bus.context;
    const compressor=ctx.createDynamicsCompressor();
    compressor.threshold.value=-6;
    compressor.knee.value=12;
    compressor.ratio.value=8;
    compressor.attack.value=.003;
    compressor.release.value=.15;
    bus.connect(compressor);
    compressor.connect(ctx.destination);
    monitor(compressor,selector);
  }
  return {gain,label,monitor,bind,paint,output};
})();
