// The track itself: two rails, the spine tube under them, cross ties, and the supports that hold it up.
(() => {
  const { V } = App.util;
  const { scene } = App.world;
  const C = App.config.colors, tk = App.config.track;
  const { count: N, points: P, normals: Nn, rights: R, quats: Q } = App.course;
  const m4 = new THREE.Matrix4();

  // centre of the spine tube at sample i
  const spine = i => P[i].clone().addScaledVector(Nn[i], -tk.spineDrop);

  /* ---------- rails, spine and ties ---------- */
  {
    // a closed curve through f(i) for every `every`-th sample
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

  /* ---------- supports ---------- */
  // Every 6 m where the spine is underneath, a column rises to its centre (so it meets it even
  // on steep slopes); a column that would pass through another part of the track is left out.
  // The loop gets a tall tower outside each flank, 2 m beyond its widest point and 3 m short of the loop's
  // top, with struts to the spine every 6 m from the flank up to the top: level arms below the tower's top;
  // above it a 1.5 m stub straight out from the spine, braced diagonally back to the tower's top
  // (a brace aimed at the spine itself would graze the track just before reaching it).
  // The spine runs on the outside of the loop, so all of this stays clear of the train.
  function planSupports() {
    const columns = [], towers = [], struts = [];

    // is any track sample within r of p?
    const nearTrack = (p, r) => {
      for (let j = 0; j < N; j++) if (P[j].distanceToSquared(p) < r * r) return true;
      return false;
    };
    // can a beam of radius r run from a to b without touching the track? Its last skipEnd m may touch.
    const fits = (a, b, r, skipEnd) => {
      const d = b.clone().sub(a), len = d.length();
      for (let u = 0; u <= len - skipEnd; u += 0.25) {
        if (nearTrack(a.clone().addScaledVector(d, u / len), r)) return false;
      }
      return true;
    };
    // can a column stand at (x, z) up to height top without passing through the track?
    // Samples next to sample i (the one it holds up, if any) do not count.
    const clear = (x, z, top, i) => {
      for (let j = 0; j < N; j++) {
        const d = Math.abs(j - i);
        if (i != null && (d <= 2 || d >= N - 2)) continue;
        const dx = P[j].x - x, dz = P[j].z - z;
        if (dx * dx + dz * dz < 0.8 * 0.8 && P[j].y < top + 0.3) return false;
      }
      return true;
    };

    // columns, wherever the track is high enough and not too steep
    for (let i = 0; i < N; i += 12) {
      const s = spine(i);
      if (s.y >= 1.6 && Nn[i].y > 0.45 && clear(s.x, s.z, s.y, i)) columns.push(s);
    }

    // the loop's towers and struts
    const [la, lb] = App.course.loop;
    let top = la;
    for (let i = la; i <= lb; i++) if (Nn[i].y < Nn[top].y) top = i;
    for (const dir of [-1, 1]) {
      // widest point of this flank: where the spine faces straight out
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
          // level arm, which may touch the track only where it meets the spine
          const a = V(tower.x, s.y, tower.z);
          if (fits(a, s, 0.75, 0.4)) struts.push([a, s]);
        } else {
          // stub out from the spine, and a brace from its end to the tower's top
          const end = s.clone().addScaledVector(Nn[i], -1.5);
          if (fits(tower, end, 0.9, 0)) {
            if (i !== top || dir < 0) struts.push([s, end]); // both flanks reach the top: one stub there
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
