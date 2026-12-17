// Drawing a frame: one picture, or two side by side for the goggles.
(() => {
  const cfg = App.config.view;
  const { renderer, scene } = App.world;
  const { camera, stereoCamera } = App.cart;

  let stereo = false;   // goggle view chosen
  let lens = 1;         // spacing of the two pictures, 1 = each centred in its half of the screen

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
  // split: draw the two-picture goggle view (only while riding; the menu always shows one picture)
  function render(split) {
    renderer.getSize(size);
    const w = size.x, h = size.y;
    if (split) {
      scene.updateMatrixWorld();
      stereoCamera.update(camera);
      renderer.setScissorTest(true);
      // each eye's picture is centred lens × a quarter of the screen from the middle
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
