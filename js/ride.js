// コースを進む列車の状態。駅で止まり、前もって計算した速度で走り、駅に戻る。
// 車体を動かし、音とメーターも更新する。
(() => {
  const { V } = App.util;
  const cfg = App.config.ride, speed = App.config.speed;
  const course = App.course, { audio } = App;
  const { rig, drawDash } = App.cart;
  const liftEnd = course.liftTop * course.step; // 駅から巻き上げの頂上までの距離（m）

  let s = 0;            // 駅からの距離（m）
  let v = 0;            // 速度（m/s）
  let state = 'wait';   // 'wait' は駅で停車中、'ride' は走行中
  let waitT = 4;        // 駅に止まっている残りの秒数
  let lap = 0;
  let lastClick = 0, dashT = 0;
  const pos = V(0, 0, 0), quat = new THREE.Quaternion();

  function place() {
    course.sample(s, pos, quat);
    rig.position.copy(pos);
    rig.quaternion.copy(quat);
  }

  function step(dt) {
    if (state === 'wait') {
      waitT -= dt;
      v = 0;
      if (waitT <= 0) state = 'ride';
    } else {
      const i = Math.floor(s / course.step) % course.count;
      let target = course.speeds[i];
      if (s < liftEnd) target = Math.min(target, v + speed.liftAccel * dt);
      v = target;
      s += v * dt;
      if (s < liftEnd && s > cfg.clickFrom && Math.floor(s / cfg.clickEvery) !== lastClick) {
        lastClick = Math.floor(s / cfg.clickEvery);
        audio.click();
      }
      if (s >= course.length) {
        s = 0;
        state = 'wait';
        waitT = cfg.stationWait;
        lap++;
      }
    }
    place();
    audio.setSpeed(v);

    // メーターは毎フレームではなく、1秒に数回だけ描き直す
    dashT -= dt;
    if (dashT <= 0) {
      dashT = 0.15;
      if (state === 'wait') {
        if (waitT > 3) drawDash('まもなく', '発車します');
        else drawDash(String(Math.ceil(waitT)), 'しっかりつかまって');
      } else {
        drawDash(Math.round(v * 3.6) + ' km/h', `高さ ${Math.round(pos.y)} m　${lap + 1}周目`);
      }
    }
  }

  // 駅に戻し、発車を待つ状態にする
  function restart() {
    s = 0;
    v = 0;
    state = 'wait';
    waitT = cfg.firstWait;
    lap = 0;
  }

  // 駅から x m の地点に移り、走行中にする
  function seek(x) {
    s = x;
    state = 'ride';
  }

  // すぐに発車する（メニューの後ろでは、列車は止まらずに回り続ける）
  function skipWait() {
    if (state === 'wait') waitT = 0;
  }

  App.ride = {
    step,
    place,
    restart,
    seek,
    skipWait,
    info: () => ({ s, v, y: pos.y, state }),
  };
})();
