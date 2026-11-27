import { randomUUID } from 'node:crypto'
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const MIME_EXTENSIONS = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
])
const SAFE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function getFilePath(directory, asset) {
  const extension = MIME_EXTENSIONS.get(asset.mimeType)
  if (!extension || !SAFE_ID.test(asset.id)) return null
  return resolve(directory, `${asset.id}.${extension}`)
}

function safeOriginalName(name) {
  const basename = String(name || 'uploaded-image').split(/[\\/]/).pop() || 'uploaded-image'
  const withoutControls = [...basename].filter((character) => {
    const codePoint = character.codePointAt(0) ?? 0
    return codePoint > 0x1f && (codePoint < 0x7f || codePoint > 0x9f)
  }).join('')
  return withoutControls.slice(0, 255) || 'uploaded-image'
}

export function createEvidenceStore({ dataDirectory }) {
  if (!dataDirectory) throw new Error('An evidence data directory is required.')
  const uploadsDirectory = resolve(dataDirectory, 'uploads')

  return {
    async save({ buffer, mimeType, originalName }) {
      const extension = MIME_EXTENSIONS.get(mimeType)
      if (!extension) throw new Error('Unsupported image content type.')

      await mkdir(uploadsDirectory, { recursive: true })
      const id = randomUUID()
      const filePath = resolve(uploadsDirectory, `${id}.${extension}`)
      await writeFile(filePath, buffer, { flag: 'wx' })
      return {
        id,
        url: `/api/evidence/${id}`,
        mimeType,
        sizeBytes: buffer.length,
        originalName: safeOriginalName(originalName),
        uploadedAt: new Date().toISOString(),
      }
    },

    read(asset) {
      const filePath = getFilePath(uploadsDirectory, asset)
      if (!filePath) return Promise.reject(new Error('Invalid stored evidence reference.'))
      return readFile(filePath)
    },

    async remove(asset) {
      const filePath = getFilePath(uploadsDirectory, asset)
      if (!filePath) throw new Error('Invalid stored evidence reference.')
      await unlink(filePath).catch((error) => {
        if (error.code !== 'ENOENT') throw error
      })
    },
  }
}
