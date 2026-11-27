const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const JPEG_END_MARKER = Buffer.from([0xff, 0xd9])
const WEBP_CHUNK_MINIMUMS = new Map([
  ['VP8 ', 10],
  ['VP8L', 5],
  ['VP8X', 10],
])

export function detectImageMimeType(buffer) {
  if (
    buffer.length >= 24
    && buffer.subarray(0, 8).equals(PNG_SIGNATURE)
    && buffer.toString('ascii', 12, 16) === 'IHDR'
    && buffer.readUInt32BE(16) > 0
    && buffer.readUInt32BE(20) > 0
    && buffer.indexOf(Buffer.from('IEND')) > 0
  ) {
    return 'image/png'
  }

  if (
    buffer.length >= 4
    && buffer[0] === 0xff
    && buffer[1] === 0xd8
    && buffer[2] === 0xff
    && buffer.subarray(buffer.length - 2).equals(JPEG_END_MARKER)
  ) {
    return 'image/jpeg'
  }

  if (buffer.length >= 20 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    const riffSize = buffer.readUInt32LE(4)
    const chunkType = buffer.toString('ascii', 12, 16)
    const chunkSize = buffer.readUInt32LE(16)
    const minimumChunkSize = WEBP_CHUNK_MINIMUMS.get(chunkType)
    if (
      minimumChunkSize !== undefined
      && chunkSize >= minimumChunkSize
      && chunkSize + 12 <= riffSize
      && riffSize + 8 <= buffer.length
    ) {
      return 'image/webp'
    }
  }

  return null
}
