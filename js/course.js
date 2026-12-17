// Turns the control points of course-layout.js into the track the train runs on: evenly spaced
// samples, each with a position, a speed and a frame (which way is forward, up and right).
(() => {
  const { V, clamp } = App.util;
  const cfg = App.config;
  const G = cfg.gravity;
  const { points: controls, loopStart, loopEnd } = App.layout;

  /* ---------- samples ---------- */
  const curve = new THREE.CatmullRomCurve3(controls, true, 'centripetal');
  curve.arcLengthDivisions = 20000; // default 200 is too coarse: spaced points would bunch and skip
  const length = curve.getLength();
  const N = Math.round(length / cfg.sampleSpacing);
  const DS = length / N;
  const P = curve.getSpacedPoints(N);
  P.pop(); // the closed curve's last point repeats the first

  const wrap = i => (i % N + N) % N;

  // tangent: forward along the track
  const T = [];
  for (let i = 0; i < N; i++) T[i] = P[wrap(i + 1)].clone().sub(P[wrap(i - 1)]).normalize();

  /* ---------- speeds from energy ---------- */
  // the top of the lift: the highest point in the first third
  let liftTop = 0;
  for (let i = 0; i < N / 3; i++) if (P[i].y > P[liftTop].y) liftTop = i;

  const sp = cfg.speed;
  const speeds = new Float32Array(N);
  const H0 = P[liftTop].y + sp.lift * sp.lift / (2 * G); // energy height, crossing the top at lift speed
  for (let i = 0; i < N; i++) {
    if (i <= liftTop) {
      speeds[i] = sp.lift;
    } else {
      const h = H0 - sp.friction * (i - liftTop) * DS;
      speeds[i] = Math.max(sp.min, Math.sqrt(Math.max(0, 2 * G * (h - P[i].y))));
    }
  }
  // brakes: walking back from the station, cap the speed to what the brakes can bring down to arrival
  let vb = sp.arrival;
  for (let i = N - 1; i > N - 1 - Math.round(sp.brakeLength / DS); i--) {
    vb = Math.sqrt(vb * vb + 2 * sp.brakeDecel * DS);
    if (speeds[i] > vb) speeds[i] = vb;
  }

  /* ---------- frames ---------- */
  // Normal (the cart's up) from world up everywhere, so straights never lean; parallel transport only
  // through the loop, with the loop's own twist spread over the loop so it rejoins the upright frame on exit.
  const UP = V(0, 1, 0);
  const uprightNormal = i => UP.clone().sub(T[i].clone().multiplyScalar(T[i].dot(UP))).normalize();
  const nearest = q => {
    let best = 0, d = Infinity;
    for (let i = 0; i < N; i++) {
      const e = P[i].distanceToSquared(q);
      if (e < d) { d = e; best = i; }
    }
    return best;
  };
  const la = nearest(controls[loopStart]), lb = nearest(controls[loopEnd]);

  const Nn = [];
  for (let i = 0; i < N; i++) Nn[i] = uprightNormal(i);
  for (let i = la + 1; i <= lb; i++) {
    const n = Nn[i - 1].clone();
    n.sub(T[i].clone().multiplyScalar(n.dot(T[i])));
    Nn[i] = n.normalize();
  }
  {
    const nu = uprightNormal(lb);
    const twist = Math.atan2(Nn[lb].clone().cross(nu).dot(T[lb]), Nn[lb].dot(nu));
    for (let i = la + 1; i <= lb; i++) Nn[i].applyAxisAngle(T[i], twist * (i - la) / (lb - la));
  }

  /* ---------- banking in turns ---------- */
  // Lean into each turn by atan(v²κ/g), κ being the curvature seen from above; fade it out as the track
  // gets steep (it only means something on the level), then smooth it so it rolls in gradually.
  const bank = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = T[wrap(i - 1)], b = T[wrap(i + 1)];
    const k = (a.z * b.x - a.x * b.z) / (2 * DS);
    const level = Math.hypot(T[i].x, T[i].z);
    bank[i] = clamp(-Math.atan(speeds[i] * speeds[i] * k / G), -cfg.bank.max, cfg.bank.max) * level * level;
  }
  const W = cfg.bank.smoothing, banked = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    let s = 0;
    for (let j = -W; j <= W; j++) s += bank[wrap(i + j)];
    banked[i] = s / (2 * W + 1);
  }

  // right vector and the cart's orientation as a quaternion (looking down -z, as three.js cameras do)
  const R = [], Q = [];
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < N; i++) {
    Nn[i].applyAxisAngle(T[i], banked[i]);
    R[i] = T[i].clone().cross(Nn[i]).normalize();
    Nn[i] = R[i].clone().cross(T[i]).normalize();
    m4.makeBasis(R[i], Nn[i], T[i].clone().negate());
    Q[i] = new THREE.Quaternion().setFromRotationMatrix(m4);
  }

  // Sets pos and quat to the position and orientation at distance s from the station.
  function sample(s, pos, quat) {
    const f = s / DS, i = Math.floor(f) % N, j = (i + 1) % N, t = f - Math.floor(f);
    pos.copy(P[i]).lerp(P[j], t);
    quat.copy(Q[i]).slerp(Q[j], t);
  }

  App.course = {
    length,        // m, one lap
    count: N,      // number of samples
    step: DS,      // m between samples (about cfg.sampleSpacing)
    points: P,     // position
    tangents: T,   // forward
    normals: Nn,   // up, out of the track
    rights: R,     // to the right
    quats: Q,      // orientation of the cart
    speeds,        // m/s
    liftTop,       // sample at the top of the lift
    loop: [la, lb], // samples where the loop starts and ends
    wrap,
    sample,
  };
})();
