// course-layout.js の制御点から、列車が走る線路を作る。等間隔の点に分け、
// それぞれに位置、速度、向き（前、上、右がどちらか）を持たせる。
(() => {
  const { V, clamp } = App.util;
  const cfg = App.config;
  const G = cfg.gravity;
  const { points: controls, loopStart, loopEnd } = App.layout;

  /* ---------- 点に分ける ---------- */
  const curve = new THREE.CatmullRomCurve3(controls, true, 'centripetal');
  curve.arcLengthDivisions = 20000; // 既定の 200 では粗すぎて、等間隔のはずの点が詰まったり飛んだりする
  const length = curve.getLength();
  const N = Math.round(length / cfg.sampleSpacing);
  const DS = length / N;
  const P = curve.getSpacedPoints(N);
  P.pop(); // 閉じた曲線なので、最後の点は最初の点と同じ

  const wrap = i => (i % N + N) % N;

  // 接線：線路に沿った前向き
  const T = [];
  for (let i = 0; i < N; i++) T[i] = P[wrap(i + 1)].clone().sub(P[wrap(i - 1)]).normalize();

  /* ---------- エネルギーから速度を求める ---------- */
  // 巻き上げの頂上：最初の 1/3 の中で、いちばん高い点
  let liftTop = 0;
  for (let i = 0; i < N / 3; i++) if (P[i].y > P[liftTop].y) liftTop = i;

  const sp = cfg.speed;
  const speeds = new Float32Array(N);
  const H0 = P[liftTop].y + sp.lift * sp.lift / (2 * G); // エネルギーを高さで表したもの。頂上を巻き上げの速度で越える
  for (let i = 0; i < N; i++) {
    if (i <= liftTop) {
      speeds[i] = sp.lift;
    } else {
      const h = H0 - sp.friction * (i - liftTop) * DS;
      speeds[i] = Math.max(sp.min, Math.sqrt(Math.max(0, 2 * G * (h - P[i].y))));
    }
  }
  // ブレーキ：駅からさかのぼり、ブレーキで到着時の速度まで落とせる速度を上限にする
  let vb = sp.arrival;
  for (let i = N - 1; i > N - 1 - Math.round(sp.brakeLength / DS); i--) {
    vb = Math.sqrt(vb * vb + 2 * sp.brakeDecel * DS);
    if (speeds[i] > vb) speeds[i] = vb;
  }

  /* ---------- 向き ---------- */
  // 法線（車体の上向き）は、どこでもワールドの上方向から作る。そのため直線で車体が傾くことはない。
  // ループの中だけは、ねじらずに向きを運ぶ計算（平行移動フレーム）を使う。ループで生じるねじれは
  // ループ全体に少しずつ割り振り、出口でふつうの上向きの向きに戻るようにする。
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

  /* ---------- カーブのバンク ---------- */
  // カーブの内側に atan(v²κ/g) だけ傾ける（κ は上から見たときの曲率）。線路が急になるほど
  // 傾きを弱める（意味があるのは水平に近いときだけ）。最後になめらかにして、傾きが少しずつ変わるようにする。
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

  // 右向きのベクトルと、車体の向きを表すクォータニオン（three.js のカメラと同じく -z が前）
  const R = [], Q = [];
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < N; i++) {
    Nn[i].applyAxisAngle(T[i], banked[i]);
    R[i] = T[i].clone().cross(Nn[i]).normalize();
    Nn[i] = R[i].clone().cross(T[i]).normalize();
    m4.makeBasis(R[i], Nn[i], T[i].clone().negate());
    Q[i] = new THREE.Quaternion().setFromRotationMatrix(m4);
  }

  // 駅から s m の地点の位置と向きを、pos と quat に入れる。
  function sample(s, pos, quat) {
    const f = s / DS, i = Math.floor(f) % N, j = (i + 1) % N, t = f - Math.floor(f);
    pos.copy(P[i]).lerp(P[j], t);
    quat.copy(Q[i]).slerp(Q[j], t);
  }

  App.course = {
    length,        // 1周の長さ（m）
    count: N,      // 点の数
    step: DS,      // 点の間隔（m、ほぼ cfg.sampleSpacing）
    points: P,     // 位置
    tangents: T,   // 前向き
    normals: Nn,   // 上向き（線路の面から外向き）
    rights: R,     // 右向き
    quats: Q,      // 車体の向き
    speeds,        // 速度（m/s）
    liftTop,       // 巻き上げの頂上の点
    loop: [la, lb], // ループの始めと終わりの点
    wrap,
    sample,
  };
})();
