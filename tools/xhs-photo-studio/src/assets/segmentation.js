/* eslint comma-dangle: ["error", "always-multiline"] */
/**
 * Person segmentation (lazy loaded). TF.js WebGL + MediaPipe selfie
 * model, all bundled in ./seg/. No WASM, no worker, no network.
 * Objects use MSZ.objectCutout instead; isPersonMask decides which
 * mask to keep.
 */
;(function (MSZ) {
  'use strict'

  const MODEL_SCRIPT = './assets/seg/seg-model.js'
  const RUNTIME_SCRIPT = './assets/seg/seg-runtime.js'
  const LOAD_TIMEOUT_MS = 25000
  const SEGMENT_TIMEOUT_MS = 15000
  const INPUT_WIDTH = 384

  let modelPromise = null

  /**
   * Append a classic script and resolve when it has executed.
   * @param {string} src package-relative script path
   * @returns {Promise<void>}
   */
  function loadScript (src) {
    return new Promise(function (resolve, reject) {
      const el = document.createElement('script')
      el.src = src
      el.async = false
      el.onload = function () { resolve() }
      el.onerror = function () {
        reject(new Error('script load failed: ' + src))
      }
      document.body.appendChild(el)
    })
  }

  /**
   * Reject when a promise takes longer than the budget.
   * @param {Promise} promise work to guard
   * @param {number} ms budget in milliseconds
   * @returns {Promise}
   */
  function withTimeout (promise, ms) {
    return new Promise(function (resolve, reject) {
      const timer = setTimeout(function () {
        reject(new Error('timeout'))
      }, ms)
      promise.then(function (value) {
        clearTimeout(timer)
        resolve(value)
      }, function (err) {
        clearTimeout(timer)
        reject(err)
      })
    })
  }

  /**
   * Load and warm up the model once; later calls reuse the same promise.
   * @returns {Promise<void>}
   */
  function ensureModel () {
    if (modelPromise) return modelPromise
    modelPromise = loadScript(MODEL_SCRIPT)
      .then(function () { return loadScript(RUNTIME_SCRIPT) })
      .then(function () {
        if (!window.MSZSeg) throw new Error('segmentation runtime missing')
        return window.MSZSeg.init()
      })
    modelPromise.catch(function () {})
    return modelPromise
  }

  /**
   * Segment the person in an image.
   * @param {HTMLImageElement} img source photo
   * @returns {Promise<{data: Float32Array, w: number, h: number}>}
   *   person probability map (rejects when unsupported / too slow)
   */
  function segment (img) {
    return withTimeout(ensureModel(), LOAD_TIMEOUT_MS).then(function () {
      const canvas = document.createElement('canvas')
      canvas.width = INPUT_WIDTH
      canvas.height = Math.round(INPUT_WIDTH * MSZ.IMG.h / MSZ.IMG.w)
      MSZ.renderer.drawCover(canvas.getContext('2d'), img,
        canvas.width, canvas.height)
      return withTimeout(window.MSZSeg.segment(canvas), SEGMENT_TIMEOUT_MS)
    })
  }

  /**
   * True when the selfie model found a substantial person region.
   * Weak or empty maps (typical on product photos) are rejected so
   * the object cut-out can take over.
   * @param {{data: Float32Array, w: number, h: number}} mask
   * @returns {boolean}
   */
  function isPersonMask (mask) {
    if (!mask || !mask.data || !mask.data.length) return false
    const data = mask.data
    let n = 0
    let high = 0
    for (let i = 0; i < data.length; i++) {
      const v = data[i]
      if (v > 0.5) n++
      if (v > high) high = v
    }
    const frac = n / data.length
    return high > 0.6 && frac >= 0.05 && frac <= 0.7
  }

  MSZ.segmentation = { segment, isPersonMask }
})(window.MSZ)
