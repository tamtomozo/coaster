// Where the rider looks: the phone's tilt (gyro) when it reports one, otherwise dragging the screen.
// A tap brings the view back to straight ahead.
(() => {
  const { V, clamp, toast } = App.util;
  const cfg = App.config.head;

  const head = new THREE.Quaternion();
  let yaw = 0, pitch = 0;           // from dragging
  let gyro = false, lastOrientation = null, wantRecenter = true;

  /* ---------- gyro ---------- */
  const yawOffset = new THREE.Quaternion(), qDevice = new THREE.Quaternion(), qTmp = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const Y = V(0, 1, 0), Z = V(0, 0, 1);
  const SCREEN_BACK = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2); // -90° about x: look out of the back of the phone

  addEventListener('deviceorientation', e => {
    if (e.alpha == null) return;
    lastOrientation = e;
    gyro = true;
  });

  function readGyro() {
    const d = Math.PI / 180, e = lastOrientation;
    const screenAngle = ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * d;
    euler.set(e.beta * d, e.alpha * d, -e.gamma * d, 'YXZ');
    qDevice.setFromEuler(euler).multiply(SCREEN_BACK).multiply(qTmp.setFromAxisAngle(Z, -screenAngle));
    if (wantRecenter) {
      // take the current heading as straight ahead
      const y = new THREE.Euler().setFromQuaternion(qDevice, 'YXZ').y;
      yawOffset.setFromAxisAngle(Y, -y);
      wantRecenter = false;
    }
    head.copy(yawOffset).multiply(qDevice);
  }

  /* ---------- drag and tap ---------- */
  const cv = App.world.renderer.domElement;
  let drag = null;
  cv.addEventListener('pointerdown', e => {
    drag = { x: e.clientX, y: e.clientY, t: performance.now(), m: 0 };
    cv.setPointerCapture(e.pointerId);
  });
  cv.addEventListener('pointermove', e => {
    if (!drag) return;
    const k = (App.view.stereo ? 2 : 1) * cfg.dragSpeed / innerHeight;
    yaw += (e.clientX - drag.x) * k;
    pitch = clamp(pitch + (e.clientY - drag.y) * k, -cfg.pitchLimit, cfg.pitchLimit);
    drag.m += Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y);
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  cv.addEventListener('pointerup', e => {
    if (drag && drag.m < cfg.tapMove) {
      if (gyro) {
        wantRecenter = true;
        toast('正面に戻しました');
      } else {
        yaw = pitch = 0;
      }
    }
    drag = null;
  });

  // The head's orientation relative to the cart, for this frame. The gyro is used only while riding.
  function update(riding) {
    if (gyro && lastOrientation && riding) readGyro();
    else head.setFromEuler(euler.set(pitch, yaw, 0, 'YXZ'));
    return head;
  }

  // Look straight ahead again.
  function reset() {
    yaw = pitch = 0;
    wantRecenter = true;
  }

  App.head = {
    update,
    reset,
    get gyro() { return gyro; },
  };
})();
