// Values you are most likely to tune, in one place. Loaded first: it also creates the App namespace
// that every other script adds its part to (App.util, App.course, App.world, ...).
// Units are metres, seconds and radians unless noted.
window.App = {};

App.config = {
  gravity: 9.8,

  // The track is resampled into points this far apart; everything else is indexed by these samples.
  sampleSpacing: 0.5,

  // Speeds are not simulated: they come from height and a friction estimate, worked out ahead of time.
  speed: {
    lift: 4,             // on the chain lift, m/s
    liftAccel: 1.5,      // pulling away from the station onto the lift, m/s²
    friction: 0.012,     // height lost per metre travelled after the lift
    min: 3,              // never slower than this, m/s
    brakeLength: 90,     // brakes act over this distance before the station
    brakeDecel: 6,       // m/s²
    arrival: 1.5,        // speed on reaching the station, m/s
  },

  // Turns are banked so the rider feels little sideways force.
  bank: {
    max: 1.1,            // steepest bank
    smoothing: 24,       // samples averaged on each side, so the bank rolls in gradually
  },

  // Cross-section of the track, measured from the line the cart runs on.
  track: {
    railOffset: 0.55,    // each rail, to the side
    railRadius: 0.07,
    spineDrop: 0.42,     // the big tube under the rails
    spineRadius: 0.17,
    tieDrop: 0.2,        // the cross ties joining rails and spine
  },

  ride: {
    firstWait: 5,        // seconds in the station before the first run
    stationWait: 5,      // seconds in the station between laps
    menuStart: 120,      // where the train is when the menu opens, m
    clickFrom: 12,       // the lift starts clicking this far from the station, m
    clickEvery: 0.7,     // m between clicks
  },

  view: {
    eyeHeight: 1.18,     // above the cart floor
    eyeSep: 0.064,       // distance between the eyes in goggle view
    fov: 72,             // vertical field of view, degrees
    fovStereo: 85,
    maxPixelRatio: 2,
    maxPixelRatioStereo: 1.5,
  },

  head: {
    dragSpeed: 2.2,      // radians turned by dragging the full screen height
    pitchLimit: 1.4,     // furthest up or down you can look by dragging
    tapMove: 8,          // pixels a pointer may move and still count as a tap
  },

  colors: {
    skyTop: 0x2f8fe0,
    horizon: 0xcfe8f7,   // also the fog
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
