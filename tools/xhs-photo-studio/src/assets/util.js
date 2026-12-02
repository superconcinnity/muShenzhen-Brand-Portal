/* eslint comma-dangle: ["error", "always-multiline"] */
/** Small pure helpers shared by the renderer modules. */
;(function (MSZ) {
  'use strict'

  /**
   * @param {number} value input
   * @param {number} min lower bound
   * @param {number} max upper bound
   * @returns {number} value limited to [min, max]
   */
  function clamp (value, min, max) {
    return Math.min(max, Math.max(min, value))
  }

  /**
   * @param {string} hex colour such as '#DFFF2F'
   * @returns {number[]} [r, g, b]
   */
  function hexToRgb (hex) {
    return [1, 3, 5].map(function (i) {
      return parseInt(hex.slice(i, i + 2), 16)
    })
  }

  /**
   * Smooth 0..1 ramp between two edges.
   * @param {number} edge0 start
   * @param {number} edge1 end
   * @param {number} value input
   * @returns {number}
   */
  function smoothstep (edge0, edge1, value) {
    const t = clamp((value - edge0) / (edge1 - edge0), 0, 1)
    return t * t * (3 - 2 * t)
  }

  /**
   * Deterministic hash in [0, 1) for stable decorative layouts.
   * @param {number} a first integer
   * @param {number} b second integer
   * @param {number} seed layout seed
   * @returns {number}
   */
  function hash (a, b, seed) {
    let v = Math.imul(a + 1 + seed * 131, 374761393) ^
      Math.imul(b + 1 + seed * 71, 668265263)
    v = Math.imul(v ^ (v >>> 13), 1274126177)
    return ((v ^ (v >>> 16)) >>> 0) / 4294967296
  }

  /**
   * @param {string} src image URL (package path, blob: or data:)
   * @returns {Promise<HTMLImageElement>}
   */
  function loadImage (src) {
    return new Promise(function (resolve, reject) {
      const img = new Image()
      img.onload = function () { resolve(img) }
      img.onerror = function () {
        reject(new Error('image load failed: ' + src))
      }
      img.src = src
    })
  }

  MSZ.util = {
    clamp,
    hexToRgb,
    smoothstep,
    hash,
    loadImage,
  }
})(window.MSZ)
