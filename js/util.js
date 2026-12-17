// ほかのスクリプトで共通に使う、小さな関数。
(() => {
  const $ = id => document.getElementById(id);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const rnd = (a, b) => a + Math.random() * (b - a);

  // f を実行し、例外も、失敗した Promise も無視する。全画面表示、画面のスリープ防止、
  // センサーの使用許可のように、ブラウザにない、または断られることがある機能に使う。
  const quiet = f => {
    try {
      const p = f();
      if (p && p.catch) p.catch(() => {});
    } catch (e) {}
  };

  // 画面の下に、短いメッセージを出す。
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
