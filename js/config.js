// いちばん調整しそうな数値を、ここに集めている。最初に読み込むファイルで、
// ほかのスクリプトが自分の部分（App.util、App.course、App.world など）を追加する名前空間 App もここで作る。
// 単位は、特に書いていなければメートル、秒、ラジアン。
window.App = {};

App.config = {
  gravity: 9.8,

  // コースはこの間隔の点に分け直す。ほかの計算は、すべてこの点の番号で扱う。
  sampleSpacing: 0.5,

  // 速度はシミュレーションせず、高さと摩擦の近似から前もって計算する。
  speed: {
    lift: 4,             // 巻き上げ中の速度（m/s）
    liftAccel: 1.5,      // 駅を出て巻き上げに向かうときの加速度（m/s²）
    friction: 0.012,     // 巻き上げのあと、1 m 進むごとに失う高さ
    min: 3,              // これより遅くはしない（m/s）
    brakeLength: 90,     // 駅の手前、この距離でブレーキをかける
    brakeDecel: 6,       // ブレーキの減速度（m/s²）
    arrival: 1.5,        // 駅に着くときの速度（m/s）
  },

  // 横向きの力をあまり感じないように、カーブではバンクをつける。
  bank: {
    max: 1.1,            // いちばん大きい傾き
    smoothing: 24,       // 前後それぞれこの数の点で平均し、傾きを少しずつ変える
  },

  // 線路の断面。車体が走る線からの距離で表す。
  track: {
    railOffset: 0.55,    // 左右のレールの、横への距離
    railRadius: 0.07,
    spineDrop: 0.42,     // レールの下にある太いパイプ（背骨）
    spineRadius: 0.17,
    tieDrop: 0.2,        // レールと背骨をつなぐ枕木
  },

  ride: {
    firstWait: 5,        // 最初に発車するまで、駅で止まっている秒数
    stationWait: 5,      // 1周ごとに駅で止まっている秒数
    menuStart: 120,      // メニューを開いたときの列車の位置（m）
    clickFrom: 12,       // 駅からこの距離で、巻き上げのカチカチ音が鳴り始める（m）
    clickEvery: 0.7,     // カチカチ音の間隔（m）
  },

  view: {
    eyeHeight: 1.18,     // 車体の床からの目の高さ
    eyeSep: 0.064,       // ゴーグル表示での左右の目の間隔
    fov: 72,             // 縦の視野角（度）
    fovStereo: 85,
    maxPixelRatio: 2,
    maxPixelRatioStereo: 1.5,
  },

  head: {
    dragSpeed: 2.2,      // 画面の高さぶんドラッグしたときに回る角度（ラジアン）
    pitchLimit: 1.4,     // ドラッグで上下に向けられる限界
    tapMove: 8,          // この画素数まで動いても、タップとみなす
  },

  colors: {
    skyTop: 0x2f8fe0,
    horizon: 0xcfe8f7,   // 霧の色も兼ねる
    skyLight: 0xdff2ff,
    groundLight: 0x4d6b2e,
    sun: 0xfff3d6,
    grass: '#5f9a3c',
    rail: 0xe0261d,
    spine: 0xf2f2f2,
    support: 0xfbfbfb,
    tree: 0x2f6b2a,
    trunk: 0x6b4a2b,
    mountain: 0x6f8fa6,
    cloud: 0xffffff,
    stationWall: 0xf4efe6,
    stationRoof: 0x2b6cb0,
    cart: 0xffc928,
    cartTrim: 0x222428,
  },
};
