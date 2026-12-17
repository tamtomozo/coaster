// Sound, made with WebAudio (no sound files): wind that grows with speed, and the lift's clicks.
// Browsers allow sound only after a tap, so start() is called from the menu buttons.
(() => {
  const { quiet } = App.util;
  let ctx = null, wind = null, windFilter = null;

  function init() {
    if (ctx) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      // two seconds of low, rumbling noise, looped
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = buf.getChannelData(0);
      let l = 0;
      for (let i = 0; i < d.length; i++) {
        l = (l + 0.04 * (Math.random() * 2 - 1)) / 1.04;
        d[i] = l * 3.5;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      windFilter = ctx.createBiquadFilter();
      windFilter.type = 'lowpass';
      wind = ctx.createGain();
      wind.gain.value = 0;
      src.connect(windFilter).connect(wind).connect(ctx.destination);
      src.start();
    } catch (e) {
      ctx = null;
    }
  }

  function start() {
    init();
    if (ctx && ctx.state === 'suspended') quiet(() => ctx.resume());
  }

  function pause() {
    if (ctx && ctx.state === 'running') quiet(() => ctx.suspend());
  }

  // one click of the lift chain
  function click() {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'square';
    o.frequency.value = 900;
    g.gain.setValueAtTime(0.08, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.03);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.04);
  }

  // wind: louder and brighter the faster the train goes (v in m/s)
  function setSpeed(v) {
    if (!ctx) return;
    wind.gain.setTargetAtTime(Math.min(0.7, (v / 28) ** 2 * 0.7), ctx.currentTime, 0.1);
    windFilter.frequency.setTargetAtTime(150 + v * 55, ctx.currentTime, 0.1);
  }

  App.audio = { start, pause, click, setSpeed };
})();
