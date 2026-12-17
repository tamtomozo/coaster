// The front car the rider sits in: its body, the dashboard showing speed and height, and the cameras.
// rig follows the track (ride.js moves it); everything else is attached to it.
(() => {
  const { scene } = App.world;
  const C = App.config.colors, view = App.config.view;

  const rig = new THREE.Object3D();
  scene.add(rig);
  const cart = new THREE.Group();
  rig.add(cart);

  // body. The cart's front is -z.
  {
    const body = new THREE.MeshLambertMaterial({ color: C.cart });
    const trim = new THREE.MeshLambertMaterial({ color: C.cartTrim });
    const box = (w, h, d, x, y, z, m) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      o.position.set(x, y, z);
      cart.add(o);
      return o;
    };
    box(1.5, 0.2, 2.6, 0, 0.3, 0.1, body);       // floor
    box(0.12, 0.55, 2.4, -0.72, 0.62, 0.1, body); // sides
    box(0.12, 0.55, 2.4, 0.72, 0.62, 0.1, body);
    const nose = box(1.5, 0.4, 0.7, 0, 0.42, -1.2, body);
    nose.rotation.x = -0.2;
    // lap bar: low and close (58° below eye level), so it shows when looking down but stays out of the
    // straight-ahead view even with the goggles' wider 85° field of view
    box(1.2, 0.07, 0.07, 0, 0.66, -0.32, trim);
    box(0.07, 0.07, 0.3, -0.45, 0.66, -0.17, trim);
    box(0.07, 0.07, 0.3, 0.45, 0.66, -0.17, trim);
  }

  // dashboard: a canvas texture, redrawn by drawDash
  const dc = document.createElement('canvas');
  dc.width = 512;
  dc.height = 192;
  const dx = dc.getContext('2d');
  const dtex = new THREE.CanvasTexture(dc);
  const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.21), new THREE.MeshBasicMaterial({ map: dtex }));
  dash.position.set(0, 0.72, -0.9);
  dash.rotation.x = -0.75;
  cart.add(dash);

  // big: the main reading in large yellow type; small: a line of white text under it
  function drawDash(big, small) {
    dx.fillStyle = '#141518';
    dx.fillRect(0, 0, 512, 192);
    dx.fillStyle = '#ffd23f';
    dx.textAlign = 'center';
    dx.font = '700 92px "Dela Gothic One",sans-serif';
    dx.fillText(big, 256, 108);
    dx.fillStyle = '#fff';
    dx.font = '700 34px "Zen Kaku Gothic New",sans-serif';
    dx.fillText(small, 256, 160);
    dtex.needsUpdate = true;
  }

  // the rider's eyes. view.js sets the field of view and aspect; head.js turns the camera.
  const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 4000);
  camera.position.set(0, view.eyeHeight, 0);
  rig.add(camera);
  const stereoCamera = new THREE.StereoCamera();
  stereoCamera.eyeSep = view.eyeSep;

  App.cart = { rig, camera, stereoCamera, drawDash };
})();
