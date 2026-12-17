// 線路のまわりのもの：木、遠くの山、雲、駅。
// 木と山と雲は、遊園地の真ん中のまわりにランダムに散らばらせる。
(() => {
  const { V, rnd } = App.util;
  const { scene } = App.world;
  const C = App.config.colors;
  const { count: N, points: P } = App.course;
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion();
  const CX = 60, CZ = -50; // 遊園地の真ん中

  // 上から見て、(x, z) が線路から d 以内にあるか
  const nearTrack = (x, z, d) => {
    for (let i = 0; i < N; i += 8) {
      const dx = P[i].x - x, dz = P[i].z - z;
      if (dx * dx + dz * dz < d * d) return true;
    }
    return false;
  };

  // 木。線路から 9 m は離す
  {
    const n = 520;
    const cone = new THREE.InstancedMesh(
      new THREE.ConeGeometry(2.4, 7, 7), new THREE.MeshLambertMaterial({ color: C.tree }), n);
    const trunk = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.35, 0.45, 2.4, 6), new THREE.MeshLambertMaterial({ color: C.trunk }), n);
    let k = 0;
    while (k < n) {
      const a = rnd(0, Math.PI * 2), r = Math.sqrt(Math.random()) * 650;
      const x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r;
      if (nearTrack(x, z, 9)) continue;
      const s = rnd(0.7, 1.6), scale = V(s, s, s);
      m4.compose(V(x, 2.4 * s + 3.5 * s, z), q0, scale);
      cone.setMatrixAt(k, m4);
      m4.compose(V(x, 1.2 * s, z), q0, scale);
      trunk.setMatrixAt(k, m4);
      k++;
    }
    scene.add(cone, trunk);
  }

  // 遠くを輪のように囲む山
  {
    const mat = new THREE.MeshPhongMaterial({ color: C.mountain, flatShading: true, shininess: 0, specular: 0 }); // r128 の Lambert には flatShading がない
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2 + rnd(-.1, .1), r = rnd(900, 1250), h = rnd(140, 300);
      const m = new THREE.Mesh(new THREE.ConeGeometry(rnd(180, 300), h, 7), mat);
      m.position.set(CX + Math.cos(a) * r, h / 2 - 5, CZ + Math.sin(a) * r);
      m.rotation.y = rnd(0, 3);
      scene.add(m);
    }
  }

  // 雲：押しつぶした球
  {
    const n = 40;
    const im = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: C.cloud }), n);
    for (let k = 0; k < n; k++) {
      const a = rnd(0, 6.3), r = rnd(350, 1100);
      m4.compose(V(CX + Math.cos(a) * r, rnd(220, 320), CZ + Math.sin(a) * r), q0,
        V(rnd(25, 50), rnd(6, 10), rnd(15, 30)));
      im.setMatrixAt(k, m4);
    }
    scene.add(im);
  }

  // 駅：2つのホーム、屋根、6本の柱
  {
    const wall = new THREE.MeshLambertMaterial({ color: C.stationWall });
    const roof = new THREE.MeshLambertMaterial({ color: C.stationRoof });
    const box = (w, h, d, x, y, z, m) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      o.position.set(x, y, z);
      scene.add(o);
    };
    box(36, 1.6, 4, 6, 0.8, -3, wall);
    box(36, 1.6, 4, 6, 0.8, 3, wall);
    box(38, 0.5, 11, 6, 6.6, 0, roof);
    for (const x of [-11, 6, 23]) for (const z of [-4.6, 4.6]) box(0.4, 5.8, 0.4, x, 3.6, z, wall);
  }
})();
