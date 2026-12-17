// The shape of the course: the control points the track is drawn through, in riding order.
// Edit this file to change the layout; course.js turns the points into a smooth track.
// y is up. The station lies along the x axis around x = 0..24, z = 0, and the train leaves towards +x;
// the rest of the course is on the -z side.
(() => {
  const { V } = App.util;
  const deg = Math.PI / 180;
  const pts = [];
  const add = (x, y, z) => pts.push(V(x, y, z));

  // Vertical profile, built the way real coasters are: from the last point, run along the ground
  // direction (dx, dz) through pieces [length m, curvature at start, curvature at end (default: same)].
  // Curvature is 1/radius, > 0 bends upward; a linear change makes a clothoid. One point every ~2 m.
  // side shifts the path sideways by that vector, eased in and out (a loop's exit clears its entry).
  // The radii are sized for the speeds there, keeping the felt force within about +4.5 G and -0.7 G.
  function profile(dx, dz, pieces, side) {
    const p = pts[pts.length - 1].clone();
    const total = pieces.reduce((sum, piece) => sum + piece[0], 0);
    let angle = 0, run = 0;
    for (const [len, k0, k1 = k0] of pieces) {
      const n = Math.ceil(len / 2), ds = len / n;
      for (let j = 0; j < n; j++) {
        const k = k0 + (k1 - k0) * (j + 0.5) / n;
        const mid = angle + k * ds / 2;
        p.x += Math.cos(mid) * dx * ds;
        p.z += Math.cos(mid) * dz * ds;
        p.y += Math.sin(mid) * ds;
        angle += k * ds;
        run += ds;
        const q = p.clone();
        if (side) q.addScaledVector(side, (1 - Math.cos(Math.PI * run / total)) / 2);
        pts.push(q);
      }
    }
  }

  // A level 180° turn of radius 50 around (cx, -50), dir +1 bulging towards +x and -1 towards -x.
  // Points every 15°; the height rises by h at the middle as sin², so the turn starts and ends level.
  function turn(cx, dir, y0, h) {
    for (let k = 0; k <= 12; k++) {
      const f = k * Math.PI / 12;
      add(cx + dir * 50 * Math.sin(f), y0 + h * Math.sin(f) ** 2, -50 + dir * 50 * Math.cos(f));
    }
  }

  // station, then the chain lift up to 42 m
  [[-10, 2, 0], [0, 2, 0], [12, 2, 0], [24, 2.2, 0], [34, 5, 0], [70, 38, 0], [80, 42, 0], [88, 42.3, 0]]
    .forEach(p => add(...p));

  // first drop (crest, 60° straight, pull-out), then a low, wide camelback
  profile(1, 0, [
    [14 * 60 * deg, -1 / 14], [21.7, 0], [28 * 60 * deg, 1 / 28], [4, 0],
    [30 * 25 * deg, 1 / 30], [50 * 50 * deg, -1 / 50], [30 * 25 * deg, 1 / 30], [6, 0],
  ]);

  // first big turn, rising to 18 m
  turn(220, 1, 3, 15);
  add(200, 2.4, -100);
  add(184, 2.1, -100);

  // loop: teardrop (clothoid) shape, wide at the bottom and tight at the top.
  // Curvature eases 0 -> a -> b (top) -> a -> 0; L is chosen so the turned angle adds up to 360°.
  const loopStart = pts.length - 1;
  {
    const a = 1 / 23, b = 1 / 8.5, L = (2 * Math.PI - 14 * a) / (a + b);
    profile(-1, 0, [[14, 0, a], [L, a, b], [L, b, a], [14, a, 0]], V(0, 0, -6));
  }
  const loopEnd = pts.length;

  // two gentle airtime hills, easing back into line for the last turn
  profile(-1, 0, [
    [10, 0], [25 * 25 * deg, 1 / 25], [45 * 50 * deg, -1 / 45], [25 * 25 * deg, 1 / 25],
    [8, 0], [25 * 20 * deg, 1 / 25], [45 * 40 * deg, -1 / 45], [25 * 20 * deg, 1 / 25], [10, 0],
  ], V(0, 0, 6));

  // last turn, back into the station (the curve closes the circuit by itself)
  turn(-25, -1, 2.5, 4);

  // loopStart and loopEnd are indices into points: the point just before the loop and the first after it.
  App.layout = { points: pts, loopStart, loopEnd };
})();
