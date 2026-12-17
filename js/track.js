// 線路そのもの：2本のレール、その下の背骨のパイプ、枕木、線路を支える支柱。
(() => {
  const { V } = App.util;
  const { scene } = App.world;
  const C = App.config.colors, tk = App.config.track;
  const { count: N, points: P, normals: Nn, rights: R, quats: Q } = App.course;
  const m4 = new THREE.Matrix4();

  // 点 i での、背骨のパイプの中心
  const spine = i => P[i].clone().addScaledVector(Nn[i], -tk.spineDrop);

  /* ---------- レール、背骨、枕木 ---------- */
  {
    // every 個おきの点 i について、f(i) を通る閉じた曲線
    const along = (f, every) => {
      const a = [];
      for (let i = 0; i < N; i += every) a.push(f(i));
      return new THREE.CatmullRomCurve3(a, true);
    };
    const railM = new THREE.MeshLambertMaterial({ color: C.rail });
    const spineM = new THREE.MeshLambertMaterial({ color: C.spine });
    const segs = Math.round(N / 2);
    for (const side of [-tk.railOffset, tk.railOffset]) {
      const rail = along(i => P[i].clone().addScaledVector(R[i], side), 2);
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(rail, segs, tk.railRadius, 6, true), railM));
    }
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(along(spine, 2), segs, tk.spineRadius, 8, true), spineM));

    const every = 2, cnt = Math.floor(N / every);
    const ties = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, 0.08, 0.18), spineM, cnt);
    const one = V(1, 1, 1);
    for (let k = 0; k < cnt; k++) {
      const i = k * every;
      m4.compose(P[i].clone().addScaledVector(Nn[i], -tk.tieDrop), Q[i], one);
      ties.setMatrixAt(k, m4);
    }
    scene.add(ties);
  }

  /* ---------- 支柱 ---------- */
  // 背骨が下側にあるところでは、6 m ごとに柱を背骨の中心まで立てる（急な斜面でも背骨に届くようにするため）。
  // ほかの部分の線路を突き抜けてしまう柱は立てない。
  // ループには、左右それぞれの外側に高い塔を立てる。塔はループのいちばん幅の広い点より 2 m 外側にあり、
  // 高さはループの頂上より 3 m 低い。そこから頂上まで 6 m ごとに、背骨へ梁を渡す。塔の頂上より下では水平の腕、
  // 上では背骨からまっすぐ外へ 1.5 m の短い腕を出し、その先から塔の頂上へ斜めの梁で支える
  // （背骨そのものに向けた梁は、背骨に届く直前で線路をかすめてしまう）。
  // 背骨はループの外側を通っているので、これらはどれも列車にぶつからない。
  function planSupports() {
    const columns = [], towers = [], struts = [];

    // p から r 以内に、線路の点があるか
    const nearTrack = (p, r) => {
      for (let j = 0; j < N; j++) if (P[j].distanceToSquared(p) < r * r) return true;
      return false;
    };
    // 半径 r の梁を、a から b まで線路に触れずに渡せるか。終わりの skipEnd m は触れてもよい。
    const fits = (a, b, r, skipEnd) => {
      const d = b.clone().sub(a), len = d.length();
      for (let u = 0; u <= len - skipEnd; u += 0.25) {
        if (nearTrack(a.clone().addScaledVector(d, u / len), r)) return false;
      }
      return true;
    };
    // (x, z) に高さ top までの柱を立てても、線路を突き抜けないか。
    // 支える点 i（あれば）の近くの点は数えない。
    const clear = (x, z, top, i) => {
      for (let j = 0; j < N; j++) {
        const d = Math.abs(j - i);
        if (i != null && (d <= 2 || d >= N - 2)) continue;
        const dx = P[j].x - x, dz = P[j].z - z;
        if (dx * dx + dz * dz < 0.8 * 0.8 && P[j].y < top + 0.3) return false;
      }
      return true;
    };

    // 柱：線路が十分に高く、急すぎないところすべてに立てる
    for (let i = 0; i < N; i += 12) {
      const s = spine(i);
      if (s.y >= 1.6 && Nn[i].y > 0.45 && clear(s.x, s.z, s.y, i)) columns.push(s);
    }

    // ループの塔と梁
    const [la, lb] = App.course.loop;
    let top = la;
    for (let i = la; i <= lb; i++) if (Nn[i].y < Nn[top].y) top = i;
    for (const dir of [-1, 1]) {
      // こちら側でいちばん幅の広い点：背骨がまっすぐ外を向いているところ
      let w = top;
      for (let i = top; i >= la && i <= lb; i += dir) if (Math.abs(Nn[i].y) < Math.abs(Nn[w].y)) w = i;
      const out = V(-Nn[w].x, 0, -Nn[w].z).normalize();
      const tower = spine(w).addScaledVector(out, 2);
      tower.y = P[top].y - 3;
      if (!clear(tower.x, tower.z, tower.y, null)) continue;
      towers.push(tower);

      for (let i = top; i >= la && i <= lb && Nn[i].y < 0.45; i += 12 * dir) {
        const s = spine(i);
        if (s.y < tower.y) {
          // 水平の腕。線路に触れてよいのは、背骨とつながるところだけ
          const a = V(tower.x, s.y, tower.z);
          if (fits(a, s, 0.75, 0.4)) struts.push([a, s]);
        } else {
          // 背骨から外へ出す短い腕と、その先から塔の頂上への斜めの梁
          const end = s.clone().addScaledVector(Nn[i], -1.5);
          if (fits(tower, end, 0.9, 0)) {
            if (i !== top || dir < 0) struts.push([s, end]); // 頂上には左右どちらからも届くので、短い腕は1本だけ
            struts.push([tower, end]);
          }
        }
      }
    }
    return { columns, towers, struts };
  }

  const supports = planSupports();
  {
    const { columns, towers, struts } = supports;
    const mat = new THREE.MeshLambertMaterial({ color: C.support });
    const q0 = new THREE.Quaternion(), xAxis = V(1, 0, 0);

    const cm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 1, 0.4), mat, columns.length);
    columns.forEach((c, k) => {
      m4.compose(V(c.x, c.y / 2, c.z), q0, V(1, c.y, 1));
      cm.setMatrixAt(k, m4);
    });
    scene.add(cm);

    const tm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 1, 0.6), mat, towers.length);
    towers.forEach((t, k) => {
      m4.compose(V(t.x, t.y / 2 + 0.15, t.z), q0, V(1, t.y + 0.3, 1));
      tm.setMatrixAt(k, m4);
    });
    scene.add(tm);

    const sm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.25, 0.25), mat, struts.length);
    struts.forEach(([a, b], k) => {
      const d = b.clone().sub(a), len = d.length();
      const mid = a.clone().add(b).multiplyScalar(0.5);
      m4.compose(mid, new THREE.Quaternion().setFromUnitVectors(xAxis, d.normalize()), V(len + 0.3, 1, 1));
      sm.setMatrixAt(k, m4);
    });
    scene.add(sm);
  }

  App.track = { spine, supports };
})();
