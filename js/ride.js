// The train's progress round the course: waiting in the station, then riding at the precomputed
// speeds until it is back. Moves the cart, and updates the sound and the dashboard.
(() => {
  const { V } = App.util;
  const cfg = App.config.ride, speed = App.config.speed;
  const course = App.course, { audio } = App;
  const { rig, drawDash } = App.cart;
  const liftEnd = course.liftTop * course.step; // m from the station to the top of the lift

  let s = 0;            // m from the station
  let v = 0;            // m/s
  let state = 'wait';   // 'wait' in the station, or 'ride'
  let waitT = 4;        // seconds left in the station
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

    // the dashboard is redrawn a few times a second, not every frame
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

  // back to the station, about to leave
  function restart() {
    s = 0;
    v = 0;
    state = 'wait';
    waitT = cfg.firstWait;
    lap = 0;
  }

  // jump to s m from the station, moving
  function seek(x) {
    s = x;
    state = 'ride';
  }

  // leave the station now (behind the menu, the train goes round without stopping)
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
