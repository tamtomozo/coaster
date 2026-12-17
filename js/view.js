// 1フレームの描画。1画面か、ゴーグル用に左右に並べた2画面。
(() => {
  const cfg = App.config.view;
  const { renderer, scene } = App.world;
  const { camera, stereoCamera } = App.cart;

  let stereo = false;   // ゴーグル表示を選んでいるか
  let lens = 1;         // 左右の画像の間隔。1 なら、それぞれ画面の左右半分の中央に置く

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, stereo ? cfg.maxPixelRatioStereo : cfg.maxPixelRatio));
    renderer.setSize(w, h, false);
    camera.fov = stereo ? cfg.fovStereo : cfg.fov;
    camera.aspect = stereo ? w / 2 / h : w / h;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);

  function setStereo(on) {
    stereo = on;
    document.body.classList.toggle('stereo', on);
    resize();
  }

  const size = new THREE.Vector2();
  // split：ゴーグル用の2画面で描く（乗っている間だけ。メニューではいつも1画面）
  function render(split) {
    renderer.getSize(size);
    const w = size.x, h = size.y;
    if (split) {
      scene.updateMatrixWorld();
      stereoCamera.update(camera);
      renderer.setScissorTest(true);
      // それぞれの目の画像の中心は、画面の中央から lens × 画面の幅の 1/4 だけ離す
      const centres = [w / 2 - w / 4 * lens, w / 2 + w / 4 * lens];
      const eyes = [stereoCamera.cameraL, stereoCamera.cameraR];
      for (let e = 0; e < 2; e++) {
        renderer.setScissor(e * w / 2, 0, w / 2, h);
        renderer.setViewport(centres[e] - w / 4, 0, w / 2, h);
        renderer.render(scene, eyes[e]);
      }
      renderer.setScissorTest(false);
    } else {
      renderer.setViewport(0, 0, w, h);
      renderer.render(scene, camera);
    }
  }

  App.view = {
    resize,
    setStereo,
    render,
    get stereo() { return stereo; },
    get lens() { return lens; },
    set lens(k) { lens = k; },
  };
})();
