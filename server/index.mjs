import { createServer } from 'node:http'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApp, isMainModule } from './app.mjs'
import { createIssueStore } from './storage/issueStore.mjs'

const projectRoot = fileURLToPath(new URL('../', import.meta.url))

export async function startServer() {
  const port = Number(process.env.PORT || 3001)
  const host = process.env.HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1')
  const store = createIssueStore()
  await store.initialize()
  const buildDirectory = resolve(projectRoot, 'dist')
  const app = createApp({
    store,
    staticDirectory: existsSync(resolve(buildDirectory, 'index.html')) ? buildDirectory : undefined,
  })
  const server = createServer(app)

  server.listen(port, host, () => {
    console.log(`STILLTHERE API listening on http://${host}:${port}`)
    if (process.env.NODE_ENV === 'production') {
      console.log('Serving the production frontend from dist/')
    }
  })

  return server
}

if (isMainModule(import.meta.url)) {
  startServer().catch((error) => {
    console.error('Unable to start the STILLTHERE server:', error)
    process.exitCode = 1
  })
}
