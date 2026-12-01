// loads the demo data into the local supabase stack and writes .env.demo.local for `npm run dev:demo`
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

const config = readFileSync('supabase/config.jsonc', 'utf8')
const projectId = config.match(/"project_id":\s*"([^"]+)"/)?.[1]
if (!projectId) throw new Error('project_id not found in supabase/config.jsonc')

const status = spawnSync('npx supabase status -o json', { shell: true, encoding: 'utf8' })
const json = status.stdout.slice(status.stdout.indexOf('{'), status.stdout.lastIndexOf('}') + 1)
if (status.status !== 0 || !json) {
  console.error(status.stderr || status.stdout)
  throw new Error('local supabase is not running, start it with `npm run demo:db`')
}
const vars = JSON.parse(json)
const apiUrl = vars.API_URL
const anonKey = vars.ANON_KEY ?? vars.PUBLISHABLE_KEY
if (!apiUrl || !anonKey) throw new Error(`unexpected status output: ${Object.keys(vars).join(', ')}`)

if (!apiUrl.includes('127.0.0.1') && !apiUrl.includes('localhost')) {
  throw new Error(`refusing to load demo data into a non-local database: ${apiUrl}`)
}

const psql = spawnSync(
  'docker',
  ['exec', '-i', `supabase_db_${projectId}`, 'psql', '-v', 'ON_ERROR_STOP=1', '-q', '-U', 'postgres', '-d', 'postgres'],
  { input: readFileSync('supabase/demo/demo.sql', 'utf8'), encoding: 'utf8' },
)
if (psql.status !== 0) {
  console.error(psql.stderr || psql.stdout)
  throw new Error('loading supabase/demo/demo.sql failed')
}

writeFileSync(
  '.env.demo.local',
  [
    `VITE_SUPABASE_URL=${apiUrl}`,
    `VITE_SUPABASE_ANON_KEY=${anonKey}`,
    'VITE_DEMO=true',
    'VITE_DEFAULT_LANGUAGE=en',
    'VITE_APP_NAME=Barber App Demo',
    'VITE_APP_SHORT_NAME=Barber Demo',
    '',
  ].join('\n'),
)

console.log('Demo data loaded. Run `npm run dev:demo` and open http://localhost:5173')
