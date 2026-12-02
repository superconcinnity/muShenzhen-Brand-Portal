/* eslint comma-dangle: ["error", "always-multiline"] */
/**
 * Bridge to the Xiaohongshu minitool container (window.xhs.miniTool).
 * Only documented APIs are used: postNote, saveImageToPhotosAlbum,
 * writeTempFile, getLaunchOptions. Everything is feature detected.
 */
;(function (MSZ) {
  'use strict'

  /** @returns {object|null} the miniTool bridge when injected */
  function getMiniTool () {
    return (window.xhs && window.xhs.miniTool) || null
  }

  /**
   * @param {object} launchOptions window.xhs.launchOptions or result
   * @returns {number|null} build version, null when unknown
   */
  function readBuildVersion (launchOptions) {
    const env = launchOptions && launchOptions.miniToolEnv
    const value = env && env.buildVersion
    if (typeof value !== 'number' && typeof value !== 'string') return null
    if (!/^[1-9]\d{6,}$/.test(String(value))) return null
    const num = Number(value)
    return Number.isSafeInteger(num) ? num : null
  }

  /** @returns {Promise<number|null>} container build version */
  function getBuildVersion () {
    const syncVersion = readBuildVersion(window.xhs && window.xhs.launchOptions)
    if (syncVersion !== null) return Promise.resolve(syncVersion)
    const miniTool = getMiniTool()
    if (!miniTool || typeof miniTool.getLaunchOptions !== 'function') {
      return Promise.resolve(null)
    }
    return miniTool.getLaunchOptions().then(readBuildVersion, function () {
      return null
    })
  }

  /**
   * Render the final 1080x1440 poster.
   * @returns {string} JPEG data URL
   */
  function exportDataUrl () {
    const canvas = document.createElement('canvas')
    canvas.width = MSZ.CANVAS_W
    canvas.height = MSZ.CANVAS_H
    MSZ.renderer.renderAll(canvas, 1)
    return canvas.toDataURL('image/jpeg', 0.92)
  }

  /**
   * Prefer a temp file path over a long data URL (per container docs).
   * @param {object} miniTool container bridge
   * @param {string} dataUrl image data URL
   * @returns {Promise<string>} file path, or the data URL as fallback
   */
  function toFilePath (miniTool, dataUrl) {
    if (typeof miniTool.writeTempFile !== 'function') {
      return Promise.resolve(dataUrl)
    }
    return miniTool.writeTempFile({ data: dataUrl }).then(function (res) {
      return (res && res.filePath) || dataUrl
    }, function () { return dataUrl })
  }

  /** @returns {boolean} true when the publish page can be opened */
  function canPublish () {
    const miniTool = getMiniTool()
    return !!miniTool && typeof miniTool.postNote === 'function'
  }

  /**
   * Open the Xiaohongshu publish page with the poster and prefilled text.
   * @param {{title: string, content: string, dataUrl: string}} note
   * @returns {Promise} postNote result (rejects with errMsg)
   */
  function publishNote (note) {
    const miniTool = getMiniTool()
    if (!canPublish()) return Promise.reject(new Error('postNote missing'))
    return toFilePath(miniTool, note.dataUrl).then(function (path) {
      // Documented minitool fields only (title, content, pageType,
      // mediaInfo). There is no official topics/tags parameter.
      return miniTool.postNote({
        title: note.title,
        content: note.content,
        pageType: 'photo_publish',
        mediaInfo: { image_resources: [{ url: path }] },
      })
    })
  }

  /**
   * Save the poster to the system album (client 9.42+).
   * @param {string} dataUrl image data URL
   * @returns {Promise<boolean>} false when the container cannot do it
   */
  function saveToAlbum (dataUrl) {
    const miniTool = getMiniTool()
    return getBuildVersion().then(function (version) {
      const isSupported = version !== null &&
        Math.floor(version / 1000) >= MSZ.SAVE_MIN_CLIENT &&
        !!miniTool && typeof miniTool.saveImageToPhotosAlbum === 'function'
      if (!isSupported) return false
      return toFilePath(miniTool, dataUrl).then(function (path) {
        return miniTool.saveImageToPhotosAlbum({ filePath: path })
      }).then(function () { return true })
    })
  }

  MSZ.host = {
    canPublish,
    exportDataUrl,
    publishNote,
    saveToAlbum,
  }
})(window.MSZ)
