// 乗っている先頭の車両：車体、速度と高さを表示するメーター、カメラ。
// rig が線路に沿って動き（動かすのは ride.js）、ほかはすべて rig に取りつける。
(() => {
  const { scene } = App.world;
  const C = App.config.colors, view = App.config.view;

  const rig = new THREE.Object3D();
  scene.add(rig);
  const cart = new THREE.Group();
  rig.add(cart);

  // 車体。車体の前は -z
  {
    const body = new THREE.MeshLambertMaterial({ color: C.cart });
    const trim = new THREE.MeshLambertMaterial({ color: C.cartTrim });
    const box = (w, h, d, x, y, z, m) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      o.position.set(x, y, z);
      cart.add(o);
      return o;
    };
    box(1.5, 0.2, 2.6, 0, 0.3, 0.1, body);       // 床
    box(0.12, 0.55, 2.4, -0.72, 0.62, 0.1, body); // 左右の側面
    box(0.12, 0.55, 2.4, 0.72, 0.62, 0.1, body);
    const nose = box(1.5, 0.4, 0.7, 0, 0.42, -1.2, body);
    nose.rotation.x = -0.2;
    // 安全バー：低く手前に置く（目の高さから 58° 下）。下を見れば見えるが、ゴーグルの広い 85° の視野でも、
    // 正面を見ているときは視界に入らない
    box(1.2, 0.07, 0.07, 0, 0.66, -0.32, trim);
    box(0.07, 0.07, 0.3, -0.45, 0.66, -0.17, trim);
    box(0.07, 0.07, 0.3, 0.45, 0.66, -0.17, trim);
  }

  // メーター：canvas のテクスチャで、drawDash で描き直す
  const dc = document.createElement('canvas');
  dc.width = 512;
  dc.height = 192;
  const dx = dc.getContext('2d');
  const dtex = new THREE.CanvasTexture(dc);
  const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.21), new THREE.MeshBasicMaterial({ map: dtex }));
  dash.position.set(0, 0.72, -0.9);
  dash.rotation.x = -0.75;
  cart.add(dash);

  // big：大きな黄色の文字で出す主な表示。small：その下に出す白い1行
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

  // 乗っている人の目。視野角と縦横比は view.js が決め、カメラの向きは head.js が変える。
  const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 4000);
  camera.position.set(0, view.eyeHeight, 0);
  rig.add(camera);
  const stereoCamera = new THREE.StereoCamera();
  stereoCamera.eyeSep = view.eyeSep;

  App.cart = { rig, camera, stereoCamera, drawDash };
})();
