import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createApp } from '../app.mjs'
import { createIssueStore } from '../storage/issueStore.mjs'

const JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIQAxAAAAH/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAEFAqf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAEDAQE/AV//xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAECAQE/AV//xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAY/Al//xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAE/IV//2Q==',
  'base64',
)
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/r3sAAAAASUVORK5CYII=',
  'base64',
)
const WEBP = Buffer.from(
  'UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEAAUAmJaQAA3AA/v89WAAAAA==',
  'base64',
)
const MAX_FILE_SIZE = 8 * 1024 * 1024

async function startTestServer(dataDirectory) {
  const store = createIssueStore({ dataDirectory })
  const server = createServer(createApp({ store }))
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  return {
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve())
    }),
  }
}

async function withTestServer(run) {
  const dataDirectory = await mkdtemp(join(tmpdir(), 'stillthere-evidence-test-'))
  let server = await startTestServer(dataDirectory)
  try {
    await run({
      dataDirectory,
      getBaseUrl: () => server.baseUrl,
      async restart() {
        await server.close()
        server = await startTestServer(dataDirectory)
      },
    })
  } finally {
    await server.close()
    await rm(dataDirectory, { recursive: true, force: true })
  }
}

async function createIssue(baseUrl) {
  const response = await fetch(`${baseUrl}/api/issues`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Pothole by the library',
      description: 'A deep pothole is causing vehicles to swerve into the cycle lane.',
      category: 'Pothole',
      location: '8 Cedar Street',
    }),
  })
  assert.equal(response.status, 201)
  return (await response.json()).data
}

async function upload(baseUrl, issueId, side, content, filename, mimeType) {
  const form = new FormData()
  form.append('image', new File([content], filename, { type: mimeType }))
  return fetch(`${baseUrl}/api/issues/${encodeURIComponent(issueId)}/evidence?side=${side}`, {
    method: 'POST',
    body: form,
  })
}

async function readJson(response) {
  return response.json()
}

test('JPEG and PNG evidence persist, retrieve safely, replace per side, and reset assessment only', async () => {
  await withTestServer(async ({ dataDirectory, getBaseUrl, restart }) => {
    let baseUrl = getBaseUrl()
    const issue = await createIssue(baseUrl)
    await fetch(`${baseUrl}/api/issues/${issue.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ officialStatus: 'MARKED_RESOLVED', evidenceAssessment: 'APPARENT_IMPROVEMENT' }),
    })

    const beforeResponse = await upload(baseUrl, issue.id, 'before', JPEG, 'street-before.jpg', 'image/jpeg')
    assert.equal(beforeResponse.status, 201)
    const beforeData = (await readJson(beforeResponse)).data
    assert.equal(beforeData.evidence.mimeType, 'image/jpeg')
    assert.equal(beforeData.evidence.sizeBytes, JPEG.length)
    assert.equal(beforeData.issue.evidenceAssessment, 'NOT_ASSESSED')
    assert.equal(beforeData.issue.officialStatus, 'MARKED_RESOLVED')

    const beforeImage = await fetch(`${baseUrl}${beforeData.evidence.url}`)
    assert.equal(beforeImage.status, 200)
    assert.equal(beforeImage.headers.get('content-type'), 'image/jpeg')
    assert.equal(beforeImage.headers.get('x-content-type-options'), 'nosniff')
    assert.deepEqual(Buffer.from(await beforeImage.arrayBuffer()), JPEG)

    const afterResponse = await upload(baseUrl, issue.id, 'after', PNG, '..\\street-after.png', 'application/octet-stream')
    assert.equal(afterResponse.status, 201)
    const afterData = (await readJson(afterResponse)).data
    assert.equal(afterData.evidence.mimeType, 'image/png')
    assert.equal(afterData.evidence.originalName, 'street-after.png')
    assert.equal(afterData.issue.evidenceAssessment, 'NOT_ASSESSED')
    assert.equal(afterData.issue.beforeEvidence.length, 1)
    assert.equal(afterData.issue.afterEvidence.length, 1)

    const webpResponse = await upload(baseUrl, issue.id, 'before', WEBP, 'replacement.webp', 'image/webp')
    assert.equal(webpResponse.status, 201)
    const webpData = (await readJson(webpResponse)).data
    assert.equal(webpData.evidence.mimeType, 'image/webp')

    const replacedResponse = await upload(baseUrl, issue.id, 'before', JPEG, 'replacement.jpg', 'image/jpeg')
    assert.equal(replacedResponse.status, 201)
    const replaced = (await readJson(replacedResponse)).data
    assert.notEqual(replaced.evidence.id, webpData.evidence.id)
    assert.equal(replaced.issue.beforeEvidence.length, 1)
    assert.ok(replaced.issue.timeline.some((event) => event.type === 'BEFORE_EVIDENCE_REPLACED'))
    assert.equal((await fetch(`${baseUrl}${beforeData.evidence.url}`)).status, 404)
    assert.equal((await fetch(`${baseUrl}${webpData.evidence.url}`)).status, 404)

    const issueJson = await readJson(await fetch(`${baseUrl}/api/issues/${issue.id}`))
    assert.equal(issueJson.data.beforeEvidence[0].id, replaced.evidence.id)
    assert.equal(issueJson.data.afterEvidence[0].id, afterData.evidence.id)
    assert.ok(issueJson.data.timeline.some((event) => event.type === 'OFFICIAL_STATUS_CHANGED'))
    assert.ok(issueJson.data.timeline.some((event) => event.type === 'EVIDENCE_ASSESSMENT_UPDATED'))

    const storedIssueData = await readFile(join(dataDirectory, 'issues.json'), 'utf8')
    assert.equal(storedIssueData.includes(JPEG.toString('base64')), false)

    await restart()
    baseUrl = getBaseUrl()
    const persistedBefore = await fetch(`${baseUrl}${replaced.evidence.url}`)
    assert.equal(persistedBefore.headers.get('content-type'), 'image/jpeg')
    assert.deepEqual(Buffer.from(await persistedBefore.arrayBuffer()), JPEG)
    const persistedAfter = await fetch(`${baseUrl}${afterData.evidence.url}`)
    assert.equal(persistedAfter.status, 200)
    assert.deepEqual(Buffer.from(await persistedAfter.arrayBuffer()), PNG)

    const overview = (await readJson(await fetch(`${baseUrl}/api/dashboard/overview`))).data
    const savedIssues = (await readJson(await fetch(`${baseUrl}/api/issues`))).data.items
    assert.equal(overview.totalReportedIssues, savedIssues.length)
    assert.equal(
      overview.issuesAwaitingAssessment,
      savedIssues.filter((savedIssue) => savedIssue.evidenceAssessment === 'NOT_ASSESSED').length,
    )
  })
})

test('uploads reject missing issues, invalid sides, unsupported signatures, missing files, and oversized images', async () => {
  await withTestServer(async ({ getBaseUrl }) => {
    const baseUrl = getBaseUrl()
    const issue = await createIssue(baseUrl)

    const missingIssue = await upload(baseUrl, 'no-such-issue', 'before', JPEG, 'valid.jpg', 'image/jpeg')
    assert.equal(missingIssue.status, 404)
    assert.equal((await readJson(missingIssue)).error.code, 'ISSUE_NOT_FOUND')

    const invalidSide = await upload(baseUrl, issue.id, 'sideways', JPEG, 'valid.jpg', 'image/jpeg')
    assert.equal(invalidSide.status, 400)
    assert.equal((await readJson(invalidSide)).error.code, 'INVALID_EVIDENCE_SIDE')

    const missingFile = await fetch(`${baseUrl}/api/issues/${issue.id}/evidence?side=before`, {
      method: 'POST',
      body: new FormData(),
    })
    assert.equal(missingFile.status, 400)
    assert.equal((await readJson(missingFile)).error.code, 'MISSING_FILE')

    const disguisedFile = await upload(baseUrl, issue.id, 'before', Buffer.from('<svg></svg>'), 'image.jpg', 'image/jpeg')
    assert.equal(disguisedFile.status, 400)
    assert.equal((await readJson(disguisedFile)).error.code, 'UNSUPPORTED_IMAGE')

    const oversizedImage = Buffer.alloc(MAX_FILE_SIZE + 1)
    JPEG.copy(oversizedImage)
    oversizedImage.set([0xff, 0xd9], oversizedImage.length - 2)
    const tooLarge = await upload(baseUrl, issue.id, 'before', oversizedImage, 'too-large.jpg', 'image/jpeg')
    assert.equal(tooLarge.status, 413)
    assert.equal((await readJson(tooLarge)).error.code, 'EVIDENCE_TOO_LARGE')

    const unknownEvidence = await fetch(`${baseUrl}/api/evidence/not-a-real-id`)
    assert.equal(unknownEvidence.status, 404)
    assert.equal((await readJson(unknownEvidence)).error.code, 'EVIDENCE_NOT_FOUND')
  })
})
