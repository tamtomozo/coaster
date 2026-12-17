// 全体をまとめる：メニューとボタン、毎フレームの処理、起動。最後に読み込む。
(() => {
  const { $, quiet, toast } = App.util;
  const { audio, head, ride, view } = App;
  const { camera } = App.cart;

  let riding = false; // メニューを表示している間は false

  /* ---------- 毎フレームの処理 ---------- */
  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!riding) ride.skipWait(); // メニューの後ろでは、列車は止まらずに回り続ける
    ride.step(dt);
    camera.quaternion.copy(head.update(riding));
    view.render(view.stereo && riding);
  }

  /* ---------- メニュー ---------- */
  function start(stereo) {
    audio.start();
    // iPhone では、モーションセンサーの使用許可を求める。許可はタップの中で求める必要がある
    if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) {
      quiet(() => DeviceOrientationEvent.requestPermission());
    }
    const fs = document.documentElement.requestFullscreen;
    if (fs) {
      quiet(() => fs.call(document.documentElement)
        .then(() => screen.orientation && screen.orientation.lock('landscape')));
    }
    if (navigator.wakeLock) quiet(() => navigator.wakeLock.request('screen'));

    riding = true;
    document.body.classList.add('riding');
    view.setStereo(stereo);
    ride.restart();
    head.reset();
    setTimeout(() => toast(head.gyro ? 'スマホの傾きで見回せます（タップで正面に戻る）' : 'ドラッグで見回せます'), 1200);
  }

  function backToMenu() {
    riding = false;
    document.body.classList.remove('riding');
    view.setStereo(false);
    head.reset();
    audio.pause();
    if (document.fullscreenElement) quiet(() => document.exitFullscreen());
  }

  function setLens(percent) {
    view.lens = percent / 100;
    $('lens').value = percent;
    $('lensv').textContent = $('lens').value;
  }

  $('vr').onclick = () => start(true);
  $('mono').onclick = () => start(false);
  $('back').onclick = backToMenu;
  $('sw').onclick = () => view.setStereo(!view.stereo);
  $('lens').oninput = e => setLens(e.target.value);

  /* ---------- 起動 ---------- */
  // ホットリロードのある環境（window.claude.hot）では、再読み込みしても左右の画像の間隔を引き継ぐ。
  const hot = window.claude && window.claude.hot;
  function boot(saved) {
    if (saved && saved.k) setLens(Math.round(saved.k * 100));
    if (hot) hot.snapshot(() => ({ k: view.lens }));
    view.resize();
    ride.seek(App.config.ride.menuStart);
    ride.place();
    frame();
  }

  // ブラウザのコンソールでのデバッグ用：coaster.seek(450)、coaster.info()
  window.coaster = { len: App.course.length, seek: ride.seek, info: ride.info };

  if (hot && hot.ready) hot.ready(boot);
  else boot((hot && hot.data) || {});
})();
