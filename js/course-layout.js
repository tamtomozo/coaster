// コースの形。線路が通る制御点を、走る順に並べる。
// コースの形を変えるときは、このファイルを編集する。なめらかな線路にするのは course.js。
// y が上。駅は x 軸に沿って x = 0〜24、z = 0 のあたりにあり、列車は +x の向きに出発する。
// コースのほかの部分は -z の側にある。
(() => {
  const { V } = App.util;
  const deg = Math.PI / 180;
  const pts = [];
  const add = (x, y, z) => pts.push(V(x, y, z));

  // 縦の形を、実際のコースターと同じ考え方で作る。最後の点から、地面の上の向き (dx, dz) に進みながら、
  // 区間 [長さ m, 始めの曲率, 終わりの曲率（省略すると始めと同じ）] を順につなぐ。
  // 曲率は 1/半径で、正なら上向きに曲がる。曲率を直線的に変えるとクロソイドになる。点はおよそ 2 m ごと。
  // side を渡すと、その向きにコースを横にずらす。ずれは少しずつ入って少しずつ戻る（ループの出口が入口とぶつからないようにする）。
  // 半径はそこを走る速度に合わせてあり、感じる力がおよそ +4.5 G〜-0.7 G に収まる。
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

  // (cx, -50) を中心とする半径 50 の、180° のカーブ。dir が +1 なら +x 側に、-1 なら -x 側にふくらむ。
  // 点は 15° ごと。高さは真ん中で h だけ上がり、sin² で変えるので、カーブの始めと終わりは水平になる。
  function turn(cx, dir, y0, h) {
    for (let k = 0; k <= 12; k++) {
      const f = k * Math.PI / 12;
      add(cx + dir * 50 * Math.sin(f), y0 + h * Math.sin(f) ** 2, -50 + dir * 50 * Math.cos(f));
    }
  }

  // 駅と、高さ 42 m までの巻き上げ
  [[-10, 2, 0], [0, 2, 0], [12, 2, 0], [24, 2.2, 0], [34, 5, 0], [70, 38, 0], [80, 42, 0], [88, 42.3, 0]]
    .forEach(p => add(...p));

  // 最初の急降下（頂上、60° の直線、引き起こし）と、低く幅の広いキャメルバック
  profile(1, 0, [
    [14 * 60 * deg, -1 / 14], [21.7, 0], [28 * 60 * deg, 1 / 28], [4, 0],
    [30 * 25 * deg, 1 / 30], [50 * 50 * deg, -1 / 50], [30 * 25 * deg, 1 / 30], [6, 0],
  ]);

  // 1つ目の大カーブ。高さ 18 m まで上る
  turn(220, 1, 3, 15);
  add(200, 2.4, -100);
  add(184, 2.1, -100);

  // ループ：下が広く、上が狭いしずく形（クロソイド）。
  // 曲率は 0 → a → b（頂上）→ a → 0 と変わる。L は、曲がる角度の合計が 360° になるように決める。
  const loopStart = pts.length - 1;
  {
    const a = 1 / 23, b = 1 / 8.5, L = (2 * Math.PI - 14 * a) / (a + b);
    profile(-1, 0, [[14, 0, a], [L, a, b], [L, b, a], [14, a, 0]], V(0, 0, -6));
  }
  const loopEnd = pts.length;

  // ゆるやかな2つの丘。最後のカーブに向けて、横のずれを元に戻す
  profile(-1, 0, [
    [10, 0], [25 * 25 * deg, 1 / 25], [45 * 50 * deg, -1 / 45], [25 * 25 * deg, 1 / 25],
    [8, 0], [25 * 20 * deg, 1 / 25], [45 * 40 * deg, -1 / 45], [25 * 20 * deg, 1 / 25], [10, 0],
  ], V(0, 0, 6));

  // 最後のカーブで駅に戻る（コースは曲線が自動で閉じてつなぐ）
  turn(-25, -1, 2.5, 4);

  // loopStart と loopEnd は points の番号。ループの直前の点と、ループのあとの最初の点。
  App.layout = { points: pts, loopStart, loopEnd };
})();
