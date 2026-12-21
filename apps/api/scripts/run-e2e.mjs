import { spawn, spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parse } from 'dotenv'

const apiDir = fileURLToPath(new URL('../', import.meta.url))
const envFile = new URL('../.env.e2e', import.meta.url)
const fileEnv = existsSync(envFile) ? parse(readFileSync(envFile)) : {}
const databaseUrl = process.env.E2E_DATABASE_URL ?? fileEnv.E2E_DATABASE_URL ?? fileEnv.DATABASE_URL

if (!databaseUrl) {
  throw new Error('Set E2E_DATABASE_URL or DATABASE_URL in apps/api/.env.e2e for E2E runs.')
}

let parsedUrl
try {
  parsedUrl = new URL(databaseUrl)
} catch {
  throw new Error('The E2E database URL is invalid.')
}

if (
  !['postgres:', 'postgresql:'].includes(parsedUrl.protocol) ||
  !['localhost', '127.0.0.1', '[::1]'].includes(parsedUrl.hostname) ||
  parsedUrl.pathname !== '/teamflow_test'
) {
  throw new Error('E2E requires a local PostgreSQL database named teamflow_test.')
}

const env = { ...fileEnv, ...process.env, E2E: 'true', DATABASE_URL: databaseUrl }
const mode = process.argv[2]
if (!['api', 'server'].includes(mode)) throw new Error('Expected E2E mode api or server.')

for (const [command, args] of [
  ['pnpm', ['exec', 'prisma', 'migrate', 'deploy']],
  [process.execPath, ['prisma/seed.mjs']],
]) {
  const result = spawnSync(command, args, { cwd: apiDir, env, stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}

const args = mode === 'api'
  ? ['exec', 'vitest', 'run', '--config', './vitest.config.e2e.ts', ...process.argv.slice(3)]
  : ['exec', 'nest', 'start']
const child = spawn('pnpm', args, { cwd: apiDir, env, stdio: 'inherit' })
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal))
child.on('error', (error) => {
  console.error(error)
  process.exitCode = 1
})
child.on('exit', (code) => { process.exitCode = code ?? 1 })
