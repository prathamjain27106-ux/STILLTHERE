import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createApp } from '../app.mjs'
import { createIssueStore } from '../storage/issueStore.mjs'

async function withTestServer(run) {
  const dataDirectory = await mkdtemp(join(tmpdir(), 'stillthere-test-'))
  const store = createIssueStore({ dataDirectory })
  const server = createServer(createApp({ store }))
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  const address = server.address()
  const baseUrl = `http://127.0.0.1:${address.port}`

  try {
    await run({ baseUrl, dataDirectory })
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve())
    })
    await rm(dataDirectory, { recursive: true, force: true })
  }
}

async function readJson(response) {
  return response.json()
}

test('issue API validates, filters, and keeps official and evidence statuses independent', async () => {
  await withTestServer(async ({ baseUrl, dataDirectory }) => {
    const health = await readJson(await fetch(`${baseUrl}/api/health`))
    assert.deepEqual(health, { success: true, data: { status: 'ok' } })

    const initialList = await readJson(await fetch(`${baseUrl}/api/issues`))
    assert.equal(initialList.data.count, 5)
    assert.ok(initialList.data.items.every((issue) => issue.isDemoData))
    assert.ok(initialList.data.items.every((issue) => Array.isArray(issue.beforeEvidence) && Array.isArray(issue.afterEvidence)))
    assert.ok(initialList.data.items.every((issue) => issue.timeline.some(
      (event) => event.type === 'ISSUE_REPORTED' && event.occurredAt === issue.reportedAt,
    )))

    const createdResponse = await fetch(`${baseUrl}/api/issues`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Sidewalk drain is blocked',
        description: 'Water is collecting beside the curb after every rainfall.',
        category: 'Drainage',
        location: '12 Cedar Street, Portland',
      }),
    })
    assert.equal(createdResponse.status, 201)
    const created = (await readJson(createdResponse)).data
    assert.equal(created.officialStatus, 'REPORTED')
    assert.equal(created.evidenceAssessment, 'NOT_ASSESSED')
    assert.equal(created.isDemoData, false)

    const missingField = await fetch(`${baseUrl}/api/issues`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Missing details' }),
    })
    assert.equal(missingField.status, 400)
    assert.equal((await readJson(missingField)).success, false)

    const suppliedId = await fetch(`${baseUrl}/api/issues`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: created.id,
        title: 'Duplicate identity attempt',
        description: 'An incoming client cannot provide the server assigned issue identifier.',
        category: 'Drainage',
        location: '12 Cedar Street, Portland',
      }),
    })
    assert.equal(suppliedId.status, 400)

    const statusUpdate = await fetch(`${baseUrl}/api/issues/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ officialStatus: 'MARKED_RESOLVED' }),
    })
    const markedResolved = (await readJson(statusUpdate)).data
    assert.equal(markedResolved.officialStatus, 'MARKED_RESOLVED')
    assert.equal(markedResolved.evidenceAssessment, 'NOT_ASSESSED')

    const assessmentUpdate = await fetch(`${baseUrl}/api/issues/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ evidenceAssessment: 'NO_CLEAR_IMPROVEMENT' }),
    })
    const assessed = (await readJson(assessmentUpdate)).data
    assert.equal(assessed.officialStatus, 'MARKED_RESOLVED')
    assert.equal(assessed.evidenceAssessment, 'NO_CLEAR_IMPROVEMENT')

    const filtered = await readJson(await fetch(`${baseUrl}/api/issues?category=Drainage&status=MARKED_RESOLVED`))
    assert.equal(filtered.data.count, 1)
    assert.equal(filtered.data.items[0].id, created.id)

    const invalidFilter = await fetch(`${baseUrl}/api/issues?status=UNKNOWN`)
    assert.equal(invalidFilter.status, 400)

    const detail = await readJson(await fetch(`${baseUrl}/api/issues/${created.id}`))
    assert.equal(detail.data.id, created.id)

    const missingIssue = await fetch(`${baseUrl}/api/issues/not-a-real-issue`)
    assert.equal(missingIssue.status, 404)
    assert.equal((await readJson(missingIssue)).error.code, 'ISSUE_NOT_FOUND')

    const overview = await readJson(await fetch(`${baseUrl}/api/dashboard/overview`))
    assert.equal(overview.data.totalReportedIssues, 6)
    assert.equal(overview.data.markedResolvedIssues, 2)
    assert.equal(overview.data.issuesAwaitingAssessment, 3)
    assert.equal(overview.data.potentialRecurringIssues, 1)
    assert.ok(overview.data.recentlyReportedIssues.some((issue) => issue.id === created.id))

    const persistedContents = JSON.parse(await readFile(join(dataDirectory, 'issues.json'), 'utf8'))
    assert.ok(persistedContents.some((issue) => issue.id === created.id))
  })
})

test('saved reports survive a new server and concurrent creates receive unique IDs', async () => {
  await withTestServer(async ({ baseUrl, dataDirectory }) => {
    const payload = (title) => ({
      title,
      description: 'A damaged footpath is difficult to use with a stroller.',
      category: 'Damaged footpath',
      location: 'Cedar Street at 8th Avenue',
    })
    const createdResponses = await Promise.all(
      ['Footpath damage by the park', 'Footpath damage by the school', 'Footpath damage near the market']
        .map((title) => fetch(`${baseUrl}/api/issues`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload(title)),
        })),
    )
    const ids = await Promise.all(createdResponses.map(async (response) => {
      assert.equal(response.status, 201)
      return (await readJson(response)).data.id
    }))
    assert.equal(new Set(ids).size, ids.length)

    const restartedStore = createIssueStore({ dataDirectory })
    const restartedServer = createServer(createApp({ store: restartedStore }))
    await new Promise((resolve, reject) => {
      restartedServer.once('error', reject)
      restartedServer.listen(0, '127.0.0.1', resolve)
    })

    try {
      const { port } = restartedServer.address()
      const list = await readJson(await fetch(`http://127.0.0.1:${port}/api/issues`))
      assert.equal(list.data.count, 8)
      assert.ok(ids.every((id) => list.data.items.some((issue) => issue.id === id)))
    } finally {
      await new Promise((resolve, reject) => {
        restartedServer.close((error) => error ? reject(error) : resolve())
      })
    }
  })
})
