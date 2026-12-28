import { crc32 } from 'node:zlib'

// Inspect the static PNG envelope only. Leave pixel decoding, alpha coverage
// and visual inspection to the preview host. See https://www.w3.org/TR/png-3/
const depths = new Map([
  [0, [1, 2, 4, 8, 16]],
  [2, [8, 16]],
  [3, [1, 2, 4, 8]],
  [4, [8, 16]],
  [6, [8, 16]],
])

export function inspectPng(bytes, slot, requireRule) {
  const expect = (condition, message) => requireRule(condition, 'PNG_FORMAT', slot, message)
  expect(bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a', 'Expected PNG signature')
  let width, height, type, depth
  let palette = false
  let dataBytes = 0
  let started = false
  let previous = ''
  for (let start = 8; ;) {
    expect(start + 12 <= bytes.length, 'Truncated chunk or missing IEND')
    const size = bytes.readUInt32BE(start)
    const end = start + 8 + size
    expect(end + 4 <= bytes.length, 'PNG chunk exceeds file size')
    const key = bytes.toString('latin1', start + 4, start + 8)
    expect(/^[A-Za-z]{2}[A-Z][A-Za-z]$/.test(key), 'Invalid chunk name')
    expect(crc32(bytes.subarray(start + 4, end)) === bytes.readUInt32BE(end), 'PNG CRC mismatch')
    expect(previous || key === 'IHDR', 'IHDR must come first')
    if (key === 'IHDR') {
      expect(!previous && size === 13, 'Invalid or repeated IHDR')
      const header = bytes.subarray(start + 8, end)
      width = header.readUInt32BE(0)
      height = header.readUInt32BE(4)
      requireRule(
        width && height && width <= 4096 && height <= 4096 && width * height <= 8_388_608,
        'PNG_DIMENSIONS',
        slot,
        'Expected positive dimensions up to 4096 per side and 8388608 pixels',
      )
      depth = header[8]
      type = header[9]
      expect(depths.get(type)?.includes(depth), 'Invalid combination of bit depth and color type')
      expect(!header[10] && !header[11] && header[12] <= 1, 'Invalid PNG encoding methods')
    } else if (key === 'PLTE') {
      expect(!palette && !started, 'Invalid palette position')
      expect(type !== 0 && type !== 4 && size && size <= 768 && size % 3 === 0, 'Invalid palette')
      expect(type !== 3 || size / 3 <= 2 ** depth, 'Palette exceeds index range')
      palette = true
    } else if (key === 'IDAT') {
      expect(type !== 3 || palette, 'Indexed PNG is missing its palette')
      expect(!started || previous === 'IDAT', 'Image data chunks must be consecutive')
      started = true
      dataBytes += size
    } else if (key === 'IEND') {
      expect(dataBytes > 0 && !size && end + 4 === bytes.length, 'Missing data or invalid end of PNG')
      const alpha = type === 4 || type === 6
      requireRule(
        alpha || slot === 'day' || slot === 'dusk',
        'PNG_ALPHA',
        slot,
        'Portraits require a grayscale or RGB PNG with an alpha channel',
      )
      return { slot, width, height, alpha, bytes: bytes.length }
    } else {
      expect(!['acTL', 'fcTL', 'fdAT'].includes(key), 'Animated PNG is not supported')
      expect(/^[a-z]/.test(key), 'Unknown critical PNG chunk')
    }
    previous = key
    start = end + 4
  }
}
