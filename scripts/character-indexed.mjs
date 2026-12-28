/**
 * Plan uniform grid sizes before decoding any sheet. A clip is an unpadded
 * run of frames. File overhead, including the palettes, is already reserved.
 */
export function fitMotionFrames(clips, pixelBudget) {
  const ranges = clips.map(({ frameWidth: w, frameHeight: h }) => ({
    min: Math.max(32 / w, 32 / h),
    max: Math.min(1, 256 / w, 256 / h),
  }))
  if (ranges.some((box) => box.min > box.max)) return
  function plan(scale) {
    let pixels = 0
    const sizes = clips.map(({ frameWidth: w, frameHeight: h, frames }, i) => {
      const ratio = Math.max(ranges[i].min, Math.min(ranges[i].max, scale))
      const width = Math.round(w * ratio),
        height = Math.round(h * ratio)
      pixels += width * height * frames
      return { width, height }
    })
    return pixels <= pixelBudget ? sizes : undefined
  }
  const full = plan(1)
  if (full) return full
  let result = plan(0)
  if (!result) return
  let low = 0,
    high = 1
  // Uniform scale keeps the two silhouettes at comparable fidelity. Each
  // source frame has at most 512 pixels per side, well below this precision.
  for (let n = 0; n < 24; n++) {
    const test = (low + high) / 2
    const next = plan(test)
    if (next) {
      low = test
      result = next
    } else high = test
  }
  return result
}

/** This function is also passed directly to Playwright. Keep it self-contained.
 * Quantize a single clip, never individual frames, so an unchanged shade stays
 * stable throughout the loop. No dithering or per-frame palette shimmer.
 */
export function indexClip(input) {
  if (input.error) return input
  const { width, height, frames, rgba } = input
  const area = width * height
  if (
    ![width, height, frames].every(Number.isSafeInteger) ||
    width < 32 ||
    height < 32 ||
    width > 256 ||
    height > 256 ||
    frames < 2 ||
    frames > 64 ||
    !(rgba instanceof Uint8ClampedArray) ||
    rgba.length !== area * frames * 4
  )
    return { error: 'DIMENSIONS' }
  const indices = new Uint8Array(area * frames)
  const palette = new Uint8Array(1024)
  const output = { width, height, indices, palette }
  // Reserve entry 0 for transparent pixels. Small palettes stay lossless.
  const exact = new Map()
  let complex = false
  for (let p = 0, i = 0; p < frames; p++) {
    let visible = false
    const end = (p + 1) * area
    for (; i < end; i++) {
      const j = i * 4,
        a = rgba[j + 3]
      if (!a) continue
      visible = true
      if (complex) continue
      const key = rgba[j] | (rgba[j + 1] << 8) | (rgba[j + 2] << 16) | (a << 24)
      let index = exact.get(key)
      if (!index) {
        if (exact.size === 255) {
          complex = true
          continue
        }
        index = exact.size + 1
        exact.set(key, index)
        palette.set(rgba.subarray(j, j + 4), index * 4)
      }
      indices[i] = index
    }
    if (!visible) return { error: 'EMPTY_FRAME' }
  }
  if (!complex) return output
  palette.fill(0)
  // 6 bits per opaque channel retain close skin tones. Soft edges use a
  // separate 4+4+4+4 histogram in premultiplied RGBA, avoiding dark fringes.
  // The histogram never grows with source resolution or frame count.
  const solid = 1 << 16,
    capacity = solid + (1 << 18)
  const count = new Uint32Array(capacity)
  const samples = new Float64Array(capacity * 4)
  const opaque = [],
    edges = []
  function bin(r, g, b, a) {
    if (a === 255) return solid + ((r >> 2) << 12) + ((g >> 2) << 6) + (b >> 2)
    return (
      ((a >> 4) << 12) |
      ((((r * a) / 255) >> 4) << 8) |
      ((((g * a) / 255) >> 4) << 4) |
      (((b * a) / 255) >> 4)
    )
  }
  for (let j = 0; j < rgba.length; j += 4) {
    const a = rgba[j + 3]
    if (!a) continue
    const id = bin(rgba[j], rgba[j + 1], rgba[j + 2], a)
    if (!count[id]++) (id >= solid ? opaque : edges).push(id)
    for (let k = 0; k < 3; k++) samples[id * 4 + k] += (rgba[j + k] * a) / 255
    samples[id * 4 + 3] += a
  }
  const weights = new Float64Array(capacity)
  for (const group of [opaque, edges])
    for (const id of group) {
      for (let k = 0; k < 4; k++) samples[id * 4 + k] /= count[id]
      // Give rare highlights and thin outlines some representation even when
      // large flat fills dominate the pixel count.
      weights[id] = Math.pow(count[id], 0.8)
    }
  const importance = [2.5, 3.5, 2, 4.5]
  function box(ids) {
    const mean = [0, 0, 0, 0],
      square = [0, 0, 0, 0]
    let total = 0
    for (const id of ids) {
      const weight = weights[id]
      total += weight
      for (let k = 0; k < 4; k++) {
        const value = samples[id * 4 + k]
        mean[k] += value * weight
        square[k] += value * value * weight
      }
    }
    let axis = 0,
      priority = 0
    for (let k = 0; k < 4; k++) {
      mean[k] /= total
      const error = importance[k] * (square[k] - mean[k] * mean[k] * total)
      if (ids.length > 1 && error > priority) {
        axis = k
        priority = error
      }
    }
    return { ids, mean, total, axis, priority }
  }
  const boxes = [opaque, edges].filter((group) => group.length).map(box)
  while (boxes.length < 255) {
    let best = 0
    for (let k = 1; k < boxes.length; k++) if (boxes[k].priority > boxes[best].priority) best = k
    const { ids, total, axis, priority } = boxes[best]
    if (priority < 1e-8) break
    ids.sort((i, j) => samples[4 * i + axis] - samples[4 * j + axis] || i - j)
    let cut = 0,
      acc = 0
    while (cut < ids.length - 1 && acc < total / 2) acc += weights[ids[cut++]]
    boxes[best] = box(ids.slice(0, cut))
    boxes.push(box(ids.slice(cut)))
  }
  // Refine the weighted median cuts twice. Never move an opaque interior
  // pixel into the translucent group. Convert to straight RGBA only at output.
  const mapping = new Uint8Array(capacity)
  for (const group of [opaque, edges]) {
    if (!group.length) continue
    const centers = boxes
      .map(({ mean, ids }, i) => ({ mean, index: i + 1, opaque: ids[0] >= solid }))
      .filter((c) => c.opaque === (group === opaque))
    for (let pass = 0; pass < 3; pass++) {
      const sum = new Float64Array(256 * 5)
      for (const id of group) {
        const offset = id * 4
        let nearest = 0,
          best = Infinity
        for (let c = 0; c < centers.length; c++) {
          const mean = centers[c].mean
          const dr = samples[offset] - mean[0],
            dg = samples[offset + 1] - mean[1]
          const db = samples[offset + 2] - mean[2],
            da = samples[offset + 3] - mean[3]
          const distance =
            dr * dr * importance[0] +
            dg * dg * importance[1] +
            db * db * importance[2] +
            da * da * importance[3]
          if (distance < best) {
            best = distance
            nearest = c
          }
        }
        mapping[id] = centers[nearest].index
        if (pass === 2) continue
        for (let k = 0; k < 4; k++) sum[nearest * 5 + k] += weights[id] * samples[offset + k]
        sum[nearest * 5 + 4] += weights[id]
      }
      if (pass !== 2)
        for (let c = 0; c < centers.length; c++) {
          const total = sum[c * 5 + 4]
          if (total) for (let k = 0; k < 4; k++) centers[c].mean[k] = sum[c * 5 + k] / total
        }
    }
    for (const { mean, index } of centers) {
      for (let k = 0; k < 3; k++)
        palette[index * 4 + k] = Math.min(255, Math.round((mean[k] * 255) / mean[3]))
      palette[index * 4 + 3] = group === opaque ? 255 : Math.min(254, Math.max(1, Math.round(mean[3])))
    }
  }
  for (let i = 0; i < indices.length; i++) {
    const j = i * 4
    indices[i] = rgba[j + 3] ? mapping[bin(rgba[j], rgba[j + 1], rgba[j + 2], rgba[j + 3])] : 0
  }
  return output
}
