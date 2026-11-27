import express from 'express'
import multer from 'multer'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createEvidenceStore } from './storage/evidenceStore.mjs'
import { detectImageMimeType } from './validation/imageSignatures.mjs'
import {
  EVIDENCE_ASSESSMENTS,
  ISSUE_CATEGORIES,
  OFFICIAL_STATUSES,
} from './domain/issueModel.mjs'

const CREATE_FIELDS = ['title', 'description', 'category', 'location']
const PATCH_FIELDS = [
  ...CREATE_FIELDS,
  'officialStatus',
  'evidenceAssessment',
]
const MAX_EVIDENCE_FILE_SIZE = 8 * 1024 * 1024

class RequestError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

function assertObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new RequestError(400, 'INVALID_BODY', 'Request body must be a JSON object.')
  }
}

function validateString(value, field, minimum, maximum) {
  if (typeof value !== 'string') {
    throw new RequestError(400, 'INVALID_FIELD', `${field} must be a string.`)
  }

  const trimmed = value.trim()
  if (trimmed.length < minimum || trimmed.length > maximum) {
    throw new RequestError(400, 'INVALID_FIELD', `${field} must be between ${minimum} and ${maximum} characters.`)
  }
  return trimmed
}

function validateFields(body, { partial = false } = {}) {
  assertObject(body)
  const allowedFields = partial ? PATCH_FIELDS : CREATE_FIELDS
  const unknownFields = Object.keys(body).filter((field) => !allowedFields.includes(field))
  if (unknownFields.length) {
    throw new RequestError(400, 'UNKNOWN_FIELD', `Unsupported field: ${unknownFields[0]}.`)
  }
  if (partial && Object.keys(body).length === 0) {
    throw new RequestError(400, 'EMPTY_PATCH', 'Provide at least one field to update.')
  }

  const fields = {}
  for (const field of CREATE_FIELDS) {
    if (Object.hasOwn(body, field)) {
      if (field === 'category') {
        if (!ISSUE_CATEGORIES.includes(body.category)) {
          throw new RequestError(400, 'INVALID_CATEGORY', 'Choose a supported issue category.')
        }
        fields.category = body.category
      } else {
        const bounds = field === 'description' ? [10, 2000] : field === 'title' ? [5, 120] : [3, 200]
        fields[field] = validateString(body[field], field, ...bounds)
      }
    } else if (!partial) {
      throw new RequestError(400, 'MISSING_FIELD', `${field} is required.`)
    }
  }

  if (Object.hasOwn(body, 'officialStatus')) {
    if (!OFFICIAL_STATUSES.includes(body.officialStatus)) {
      throw new RequestError(400, 'INVALID_STATUS', 'Choose a supported official status.')
    }
    fields.officialStatus = body.officialStatus
  }
  if (Object.hasOwn(body, 'evidenceAssessment')) {
    if (!EVIDENCE_ASSESSMENTS.includes(body.evidenceAssessment)) {
      throw new RequestError(400, 'INVALID_ASSESSMENT', 'Choose a supported evidence assessment.')
    }
    fields.evidenceAssessment = body.evidenceAssessment
  }
  return fields
}

function countPotentialRecurringIssues(issues) {
  const reportsByLocation = new Map()
  for (const issue of issues) {
    const location = issue.location.toLocaleLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
    const key = `${issue.category}:${location}`
    reportsByLocation.set(key, (reportsByLocation.get(key) || 0) + 1)
  }
  return [...reportsByLocation.values()].filter((count) => count > 1).length
}

function sendSuccess(response, data, status = 200) {
  return response.status(status).json({ success: true, data })
}

export function createApp({ store, staticDirectory } = {}) {
  if (!store) throw new Error('An issue store is required.')

  const evidenceStore = createEvidenceStore({ dataDirectory: store.dataDirectory })
  const imageUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_EVIDENCE_FILE_SIZE, files: 1, fields: 0, parts: 1 },
  })
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: '1mb' }))

  app.get('/api/health', (_request, response) => {
    sendSuccess(response, { status: 'ok' })
  })

  app.get('/api/issues', async (request, response) => {
    const { category, status } = request.query
    if (category !== undefined && (typeof category !== 'string' || !ISSUE_CATEGORIES.includes(category))) {
      throw new RequestError(400, 'INVALID_CATEGORY', 'Choose a supported issue category.')
    }
    if (status !== undefined && (typeof status !== 'string' || !OFFICIAL_STATUSES.includes(status))) {
      throw new RequestError(400, 'INVALID_STATUS', 'Choose a supported official status.')
    }
    const issues = await store.list({ category, status })
    sendSuccess(response, { items: issues, count: issues.length })
  })

  app.get('/api/issues/:id', async (request, response) => {
    const issue = await store.getById(request.params.id)
    if (!issue) throw new RequestError(404, 'ISSUE_NOT_FOUND', 'Issue not found.')
    sendSuccess(response, issue)
  })

  app.post('/api/issues', async (request, response) => {
    const fields = validateFields(request.body)
    const issue = await store.create(fields)
    sendSuccess(response, issue, 201)
  })

  app.patch('/api/issues/:id', async (request, response) => {
    const fields = validateFields(request.body, { partial: true })
    const issue = await store.update(request.params.id, fields)
    if (!issue) throw new RequestError(404, 'ISSUE_NOT_FOUND', 'Issue not found.')
    sendSuccess(response, issue)
  })

  app.post('/api/issues/:id/evidence', async (request, response) => {
    const side = request.query.side
    if (side !== 'before' && side !== 'after') {
      throw new RequestError(400, 'INVALID_EVIDENCE_SIDE', 'Choose either before or after for the evidence side.')
    }

    if (!await store.getById(request.params.id)) {
      throw new RequestError(404, 'ISSUE_NOT_FOUND', 'Issue not found.')
    }

    await new Promise((resolveUpload, rejectUpload) => {
      imageUpload.single('image')(request, response, (error) => {
        if (error) rejectUpload(error)
        else resolveUpload()
      })
    })
    if (!request.file) {
      throw new RequestError(400, 'MISSING_FILE', 'Choose an image to upload.')
    }

    const mimeType = detectImageMimeType(request.file.buffer)
    if (!mimeType) {
      throw new RequestError(400, 'UNSUPPORTED_IMAGE', 'Upload a valid JPEG, PNG, or WebP image.')
    }

    const asset = await evidenceStore.save({
      buffer: request.file.buffer,
      mimeType,
      originalName: request.file.originalname,
    })
    let result
    try {
      result = await store.recordEvidence(request.params.id, side, asset)
      if (!result) throw new RequestError(404, 'ISSUE_NOT_FOUND', 'Issue not found.')
    } catch (error) {
      await evidenceStore.remove(asset).catch((cleanupError) => {
        console.error('Unable to remove an unrecorded evidence upload:', cleanupError)
      })
      throw error
    }

    if (result.previousAsset) {
      await evidenceStore.remove(result.previousAsset).catch((error) => {
        console.error('Unable to remove replaced evidence:', error)
      })
    }
    sendSuccess(response, { issue: result.issue, evidence: asset }, 201)
  })

  app.get('/api/evidence/:evidenceId', async (request, response) => {
    const storedEvidence = await store.findEvidenceById(request.params.evidenceId)
    if (!storedEvidence) {
      throw new RequestError(404, 'EVIDENCE_NOT_FOUND', 'Evidence image not found.')
    }

    let image
    try {
      image = await evidenceStore.read(storedEvidence.asset)
    } catch (error) {
      if (error.code === 'ENOENT') {
        throw new RequestError(404, 'EVIDENCE_NOT_FOUND', 'Evidence image not found.')
      }
      throw error
    }
    response
      .set('Content-Type', storedEvidence.asset.mimeType)
      .set('Content-Length', String(image.length))
      .set('X-Content-Type-Options', 'nosniff')
      .set('Cache-Control', 'private, max-age=3600')
      .send(image)
  })

  app.get('/api/dashboard/overview', async (_request, response) => {
    const issues = await store.list()
    const recentlyReportedIssues = [...issues]
      .sort((left, right) => right.reportedAt.localeCompare(left.reportedAt))
      .slice(0, 5)

    sendSuccess(response, {
      totalReportedIssues: issues.length,
      markedResolvedIssues: issues.filter((issue) => issue.officialStatus === 'MARKED_RESOLVED').length,
      issuesAwaitingAssessment: issues.filter((issue) => issue.evidenceAssessment === 'NOT_ASSESSED').length,
      potentialRecurringIssues: countPotentialRecurringIssues(issues),
      recentlyReportedIssues,
    })
  })

  app.use('/api', (_request, response) => response.status(404).json({
    success: false,
    error: { code: 'ENDPOINT_NOT_FOUND', message: 'API endpoint not found.' },
  }))

  if (staticDirectory) {
    const resolvedStaticDirectory = resolve(staticDirectory)
    app.use(express.static(resolvedStaticDirectory, { index: false }))
    app.get(/.*/, (_request, response, next) => {
      response.sendFile(resolve(resolvedStaticDirectory, 'index.html'), (error) => {
        if (error) next(error)
      })
    })
  }

  app.use((error, _request, response, _next) => {
    if (error instanceof RequestError) {
      return response.status(error.status).json({
        success: false,
        error: { code: error.code, message: error.message },
      })
    }

    if (error.type === 'entity.parse.failed') {
      return response.status(400).json({
        success: false,
        error: { code: 'INVALID_JSON', message: 'Request body must contain valid JSON.' },
      })
    }
    if (error.type === 'entity.too.large') {
      return response.status(413).json({
        success: false,
        error: { code: 'BODY_TOO_LARGE', message: 'Request body is too large.' },
      })
    }
    if (error instanceof multer.MulterError) {
      const tooLarge = error.code === 'LIMIT_FILE_SIZE'
      return response.status(tooLarge ? 413 : 400).json({
        success: false,
        error: {
          code: tooLarge ? 'EVIDENCE_TOO_LARGE' : 'INVALID_UPLOAD',
          message: tooLarge
            ? 'Each evidence image must be 8 MB or smaller.'
            : 'Upload one image using the image field.',
        },
      })
    }

    console.error('Request failed:', error)
    return response.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'An unexpected server error occurred.' },
    })
  })

  return app
}

export function isMainModule(metaUrl) {
  return process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === metaUrl
}
