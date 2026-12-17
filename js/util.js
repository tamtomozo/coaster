// Small helpers shared by the other scripts.
(() => {
  const $ = id => document.getElementById(id);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const rnd = (a, b) => a + Math.random() * (b - a);

  // Runs f, ignoring both a thrown error and a rejected promise: for browser features
  // (fullscreen, wake lock, sensor permission) that may be missing or refused.
  const quiet = f => {
    try {
      const p = f();
      if (p && p.catch) p.catch(() => {});
    } catch (e) {}
  };

  // A short message at the bottom of the screen.
  let toastTimer;
  function toast(text) {
    const m = $('msg');
    m.textContent = text;
    m.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => m.style.display = 'none', 2200);
  }

  App.util = { $, V, clamp, rnd, quiet, toast };
})();
