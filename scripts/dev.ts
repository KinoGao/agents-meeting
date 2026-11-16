import { spawn } from 'node:child_process'
import { watch } from 'node:fs'
import { cp } from 'node:fs/promises'
import { context } from 'esbuild'

const compiler = spawn(process.execPath, ['node_modules/typescript/bin/tsc', '--watch', '--preserveWatchOutput'], { stdio: 'inherit', windowsHide: true })
const server = spawn(process.execPath, ['--env-file-if-exists=.env', '--watch', 'dist/server/server.js'], { stdio: 'inherit', windowsHide: true })
const contexts = await Promise.all([
  context({ entryPoints: ['src/web/app.ts'], outfile: 'dist/server/public/app.js', bundle: true, platform: 'browser', format: 'iife', sourcemap: true }),
  context({ entryPoints: ['src/plugin/client.ts'], outfile: 'dist/plugin/client.js', bundle: true, platform: 'browser', format: 'iife', sourcemap: true }),
])
for (const build of contexts) await build.watch()
const assets = watch('src/web', async (_event, filename) => {
  if (filename && /\.(html|css|md)$/.test(filename)) await cp(`src/web/${filename}`, `dist/server/public/${filename}`).catch(console.error)
})
const stop = async () => { assets.close(); compiler.kill(); server.kill(); await Promise.all(contexts.map(build => build.dispose())); process.exit(0) }
process.once('SIGINT', stop)
process.once('SIGTERM', stop)
process.on('exit', () => { compiler.kill(); server.kill() })
console.log('Watching TypeScript and web assets. Refresh the browser after changes.')
