// 描画の準備と、シーンの動かない背景：光、霧、空、地面。
(() => {
  const C = App.config.colors;

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  document.body.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(C.horizon, 180, 1500);
  scene.add(new THREE.HemisphereLight(C.skyLight, C.groundLight, 0.85));
  const sun = new THREE.DirectionalLight(C.sun, 0.85);
  sun.position.set(300, 500, 200);
  scene.add(sun);

  // 空：大きな球の内側に、地平線の色から濃い青へのグラデーションをつける
  scene.add(new THREE.Mesh(
    new THREE.SphereGeometry(2600, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        a: { value: new THREE.Color(C.skyTop) },
        b: { value: new THREE.Color(C.horizon) },
      },
      vertexShader:
        'varying float h;' +
        'void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'uniform vec3 a;uniform vec3 b;varying float h;' +
        'void main(){gl_FragColor=vec4(mix(b,a,pow(clamp(h,0.,1.),.6)),1.);}',
    })));

  // 地面。canvas に描いた、まだら模様の芝生のテクスチャを貼る
  {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = C.grass;
    x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 1400; i++) {
      x.fillStyle = `hsl(${90 + Math.random() * 25},${40 + Math.random() * 20}%,${30 + Math.random() * 16}%)`;
      x.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(400, 400);
    t.anisotropy = 4;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshLambertMaterial({ map: t }));
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);
  }

  App.world = { renderer, scene };
})();
