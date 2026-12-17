// Ties it together: the menu and buttons, the frame loop, and start-up. Loaded last.
(() => {
  const { $, quiet, toast } = App.util;
  const { audio, head, ride, view } = App;
  const { camera } = App.cart;

  let riding = false; // false while the menu is showing

  /* ---------- frame loop ---------- */
  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!riding) ride.skipWait(); // behind the menu the train goes round without stopping
    ride.step(dt);
    camera.quaternion.copy(head.update(riding));
    view.render(view.stereo && riding);
  }

  /* ---------- menu ---------- */
  function start(stereo) {
    audio.start();
    // iPhone asks for permission to use the motion sensors; it must be asked from a tap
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

  /* ---------- start-up ---------- */
  // When hosted with hot reload (window.claude.hot), the lens setting survives a reload.
  const hot = window.claude && window.claude.hot;
  function boot(saved) {
    if (saved && saved.k) setLens(Math.round(saved.k * 100));
    if (hot) hot.snapshot(() => ({ k: view.lens }));
    view.resize();
    ride.seek(App.config.ride.menuStart);
    ride.place();
    frame();
  }

  // for debugging in the browser console: coaster.seek(450), coaster.info()
  window.coaster = { len: App.course.length, seek: ride.seek, info: ride.info };

  if (hot && hot.ready) hot.ready(boot);
  else boot((hot && hot.data) || {});
})();
