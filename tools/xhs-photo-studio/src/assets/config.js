/* eslint comma-dangle: ["error", "always-multiline"] */
/**
 * Shared constants and state. Loaded first; exposes window.MSZ.
 * All design-space coordinates are for a 1080 x 1440 poster.
 */
;(function () {
  'use strict'

  // Modest step up from v1.1 (90, 240, 900, 880): still a cute
  // framed window with generous black margins, not a full-bleed.
  const IMG = { x: 70, y: 228, w: 940, h: 920 }
  const C = {
    lime: '#DFFF2F',
    black: '#000000',
    ink: '#212121',
    purple: '#5456BE',
    gray: '#ACC0BF',
    blue: '#00B3FA',
    off: '#FAFAED',
    pink: '#E6A0E6',
  }
  const PALETTES = [
    { name: '荧光', dark: C.ink, light: C.lime, bg: [C.ink, C.purple] },
    { name: '紫荧', dark: C.purple, light: C.lime, bg: [C.ink, C.gray] },
    { name: '纸紫', dark: C.purple, light: C.off, bg: [C.ink, C.lime] },
    { name: '天蓝', dark: C.ink, light: C.blue, bg: [C.ink, C.gray] },
    { name: '粉', dark: C.ink, light: C.pink, bg: [C.ink, C.purple] },
    { name: '原图颜色', original: true },
  ]
  // Each mode only changes frame, squares, glyph mix and the
  // corner cluster (tiles that sit on the frame edges).
  const MODES = {
    makers: {
      num: '01',
      name: 'Makers',
      seed: 11,
      count: 15,
      glyphShare: 0.3,
      glyphs: [0, 1, 2, 3],
      glyphColor: C.lime,
      tiles: [C.lime, C.gray, C.purple, C.lime],
      frame: { w: 22, color: C.purple },
      strip: null,
      cluster: {
        x: 26,
        y: 1148,
        dx: 1,
        dy: 1,
        cells: [[0, 0], [1, 0], [0, 1], [2, 0]],
        colors: [C.lime, C.purple, C.gray, C.lime],
      },
    },
    moments: {
      num: '02',
      name: 'Moments',
      seed: 23,
      count: 11,
      glyphShare: 0.35,
      glyphs: [0, 1, 2, 3],
      glyphColor: C.blue,
      tiles: [C.blue, C.gray, C.blue, C.lime],
      frame: { w: 22, color: C.blue },
      strip: [C.lime, C.blue],
      cluster: {
        x: 1010,
        y: 228,
        dx: -1,
        dy: 1,
        cells: [[0, -1], [1, -1], [1, 0]],
        colors: [C.blue, C.gray, C.blue],
      },
    },
    products: {
      num: '03',
      numColor: C.gray,
      name: 'Products',
      seed: 37,
      count: 13,
      glyphShare: 0.3,
      glyphs: [0, 1, 2, 3],
      glyphColor: C.lime,
      tiles: [C.gray, C.lime, C.purple, C.gray],
      frame: { w: 22, color: C.lime },
      strip: null,
      cluster: {
        x: 1010,
        y: 1148,
        dx: -1,
        dy: -1,
        cells: [[0, 0], [-1, 0], [0, -1], [-2, 0]],
        colors: [C.lime, C.gray, C.gray, C.lime],
      },
    },
  }
  // Official minitool postNote has no topics field (see ENGINEERING-NOTES).
  // Plain-text tags stay as the documented content fallback.
  const NOTE_CONTENT = '#muShenzhen[话题]# #madeinshenzhen[话题]#'
  const DEFAULT_TITLE = '#made in shenzhen'
  const SAVE_MIN_CLIENT = 9420
  // Photo pixel-block size in design-space px (ASCII sits just under this).
  const PHOTO_BLOCK = 20
  // Keep logo and tagline, then title / footer. Side margins, frame
  // edges and the skyline band stay open so deco can overlap the frame
  // the way it did in v1.1. The header is not a single KEEP slab, so a
  // few sparse tiles may sit in the gap, not a packed mosaic.
  const KEEP = [
    [16, 0, 400, 155],
    [640, 0, 440, 110],
    [20, 168, 520, 160],
    [20, 1252, 1000, 188],
  ]
  const state = {
    img: null,
    imgUrl: null,
    mode: 'makers',
    palette: 0,
    title: '',
    brightness: 0,
    contrast: 1.2,
    threshold: 0.5,
    softness: 0.18,
    isCutoutOn: true,
    mask: null,
    maskSource: null,
    userPickedMode: false,
    segToken: 0,
    isBusy: false,
    isSegDone: true,
  }

  window.MSZ = {
    CANVAS_W: 1080,
    CANVAS_H: 1440,
    IMG,
    C,
    PALETTES,
    MODES,
    NOTE_CONTENT,
    DEFAULT_TITLE,
    SAVE_MIN_CLIENT,
    PHOTO_BLOCK,
    KEEP,
    state,
  }
})()
