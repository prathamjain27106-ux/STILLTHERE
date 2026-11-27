import { randomUUID } from 'node:crypto'
import { mkdir, open, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { demoIssues } from '../data/demoIssues.mjs'

const defaultDataDirectory = fileURLToPath(new URL('../data/', import.meta.url))

function normalizeIssue(issue) {
  return {
    ...issue,
    beforeEvidence: Array.isArray(issue.beforeEvidence) ? issue.beforeEvidence : [],
    afterEvidence: Array.isArray(issue.afterEvidence) ? issue.afterEvidence : [],
    timeline: Array.isArray(issue.timeline) && issue.timeline.length
      ? issue.timeline
      : [{ id: `${issue.id}-reported`, type: 'ISSUE_REPORTED', occurredAt: issue.reportedAt }],
  }
}

function createTimelineEvent(type, occurredAt, details = {}) {
  return { id: randomUUID(), type, occurredAt, ...details }
}

export function createIssueStore({ dataDirectory = process.env.DATA_DIR || defaultDataDirectory } = {}) {
  const resolvedDataDirectory = resolve(dataDirectory)
  const dataFile = resolve(resolvedDataDirectory, 'issues.json')
  let operationQueue = Promise.resolve()

  function serialize(operation) {
    const result = operationQueue.then(operation)
    operationQueue = result.then(() => undefined, () => undefined)
    return result
  }

  async function ensureInitialized() {
    await mkdir(resolvedDataDirectory, { recursive: true })

    try {
      await readFile(dataFile, 'utf8')
      return
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }

    let initialFile
    try {
      initialFile = await open(dataFile, 'wx')
      await initialFile.writeFile(`${JSON.stringify(demoIssues, null, 2)}\n`, 'utf8')
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
    } finally {
      await initialFile?.close()
    }
  }

  async function readIssues() {
    await ensureInitialized()
    const contents = await readFile(dataFile, 'utf8')
    const issues = JSON.parse(contents)
    if (!Array.isArray(issues)) throw new Error('Stored issue data must be an array.')
    return issues.map(normalizeIssue)
  }

  async function writeIssues(issues) {
    const temporaryFile = `${dataFile}.${process.pid}.${randomUUID()}.tmp`
    try {
      await writeFile(temporaryFile, `${JSON.stringify(issues, null, 2)}\n`, { flag: 'wx' })
      await rename(temporaryFile, dataFile)
    } catch (error) {
      await unlink(temporaryFile).catch((cleanupError) => {
        if (cleanupError.code !== 'ENOENT') throw cleanupError
      })
      throw error
    }
  }

  return {
    dataDirectory: resolvedDataDirectory,

    initialize() {
      return serialize(async () => {
        await ensureInitialized()
        await readIssues()
      })
    },

    list({ category, status } = {}) {
      return serialize(async () => {
        const issues = await readIssues()
        return structuredClone(issues
          .filter((issue) => !category || issue.category === category)
          .filter((issue) => !status || issue.officialStatus === status)
          .sort((left, right) => right.reportedAt.localeCompare(left.reportedAt)))
      })
    },

    getById(id) {
      return serialize(async () => {
        const issues = await readIssues()
        const issue = issues.find((entry) => entry.id === id)
        return issue ? structuredClone(issue) : null
      })
    },

    create(fields) {
      return serialize(async () => {
        const issues = await readIssues()
        let id = randomUUID()
        while (issues.some((issue) => issue.id === id)) id = randomUUID()

        const timestamp = new Date().toISOString()
        const issue = {
          ...fields,
          id,
          reportedAt: timestamp,
          updatedAt: timestamp,
          officialStatus: 'REPORTED',
          evidenceAssessment: 'NOT_ASSESSED',
          beforeEvidence: [],
          afterEvidence: [],
          timeline: [createTimelineEvent('ISSUE_REPORTED', timestamp)],
          isDemoData: false,
        }

        await writeIssues([...issues, issue])
        return structuredClone(issue)
      })
    },

    update(id, fields) {
      return serialize(async () => {
        const issues = await readIssues()
        const issueIndex = issues.findIndex((entry) => entry.id === id)
        if (issueIndex === -1) return null

        const existingIssue = issues[issueIndex]
        const changedFields = Object.keys(fields).filter(
          (field) => JSON.stringify(existingIssue[field]) !== JSON.stringify(fields[field]),
        )
        if (changedFields.length === 0) return structuredClone(existingIssue)

        const timestamp = new Date().toISOString()
        const updatedIssue = {
          ...existingIssue,
          ...fields,
          updatedAt: timestamp,
          timeline: [...existingIssue.timeline],
        }
        if (changedFields.includes('officialStatus')) {
          updatedIssue.timeline.push(createTimelineEvent('OFFICIAL_STATUS_CHANGED', timestamp, {
            fromOfficialStatus: existingIssue.officialStatus,
            toOfficialStatus: fields.officialStatus,
          }))
        }
        if (changedFields.includes('evidenceAssessment')) {
          updatedIssue.timeline.push(createTimelineEvent('EVIDENCE_ASSESSMENT_UPDATED', timestamp, {
            fromEvidenceAssessment: existingIssue.evidenceAssessment,
            toEvidenceAssessment: fields.evidenceAssessment,
          }))
        }
        const detailFields = changedFields.filter(
          (field) => field !== 'officialStatus' && field !== 'evidenceAssessment',
        )
        if (detailFields.length) {
          updatedIssue.timeline.push(createTimelineEvent('ISSUE_DETAILS_UPDATED', timestamp, {
            changedFields: detailFields,
          }))
        }
        issues[issueIndex] = updatedIssue
        await writeIssues(issues)
        return structuredClone(updatedIssue)
      })
    },

    recordEvidence(id, side, asset) {
      return serialize(async () => {
        if (side !== 'before' && side !== 'after') throw new Error('Invalid evidence side.')
        const issues = await readIssues()
        const issueIndex = issues.findIndex((entry) => entry.id === id)
        if (issueIndex === -1) return null

        const issue = issues[issueIndex]
        const evidenceField = `${side}Evidence`
        const previousAsset = issue[evidenceField][0] ?? null
        const timestamp = asset.uploadedAt
        const eventType = `${side.toUpperCase()}_EVIDENCE_${previousAsset ? 'REPLACED' : 'UPLOADED'}`
        const timeline = [...issue.timeline]
        if (issue.evidenceAssessment !== 'NOT_ASSESSED') {
          timeline.push(createTimelineEvent('EVIDENCE_ASSESSMENT_UPDATED', timestamp, {
            fromEvidenceAssessment: issue.evidenceAssessment,
            toEvidenceAssessment: 'NOT_ASSESSED',
          }))
        }
        timeline.push(createTimelineEvent(eventType, timestamp, {
          evidenceId: asset.id,
          ...(previousAsset ? { previousEvidenceId: previousAsset.id } : {}),
          originalName: asset.originalName,
        }))
        const updatedIssue = {
          ...issue,
          [evidenceField]: [asset],
          evidenceAssessment: 'NOT_ASSESSED',
          updatedAt: timestamp,
          timeline,
        }
        issues[issueIndex] = updatedIssue
        await writeIssues(issues)
        return { issue: structuredClone(updatedIssue), previousAsset: structuredClone(previousAsset) }
      })
    },

    findEvidenceById(evidenceId) {
      return serialize(async () => {
        const issues = await readIssues()
        for (const issue of issues) {
          for (const side of ['before', 'after']) {
            const asset = issue[`${side}Evidence`].find((entry) => entry.id === evidenceId)
            if (asset) return { issueId: issue.id, side, asset: structuredClone(asset) }
          }
        }
        return null
      })
    },
  }
}
