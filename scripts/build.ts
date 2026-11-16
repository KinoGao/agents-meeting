import { build } from 'esbuild'
import { cp, mkdir, readdir } from 'node:fs/promises'
import path from 'node:path'

await mkdir('dist/server/public', { recursive: true })
await cp('src/web/index.html', 'dist/server/public/index.html')
await cp('src/web/styles.css', 'dist/server/public/styles.css')
await cp('src/web/reference.css', 'dist/server/public/reference.css')
await cp('src/web/install.md', 'dist/server/public/install.md')
await cp('assets/plugin', 'dist/plugin', { recursive: true })
// Downloads must be self-contained: remote agents need no npm dependencies.
for (const entry of ['agent-cli', 'mcp/server']) {
  await build({ entryPoints: [`src/${entry}.ts`], outfile: `dist/${entry}.js`, bundle: true, platform: 'node', format: 'esm', target: 'node22', sourcemap: true })
}
await build({ entryPoints: ['src/web/app.ts'], outfile: 'dist/server/public/app.js', bundle: true, platform: 'browser', format: 'iife', target: 'es2022', sourcemap: true })
await build({ entryPoints: ['src/plugin/client.ts'], outfile: 'dist/plugin/client.js', bundle: true, platform: 'browser', format: 'iife', target: 'es2022', sourcemap: true })
for (const [entry, outfile] of [
  ['src/server/test-model.ts', 'dist/server/test-model.js'],
  ['src/plugin/test-panel.ts', 'dist/plugin/test-panel.js'],
  ...(await readdir('tests')).filter(name => name.endsWith('.test.ts')).map(name => [`tests/${name}`, `dist/tests/${name.replace(/\.ts$/, '.js')}`]),
]) {
  await mkdir(path.dirname(outfile), { recursive: true })
  await build({ entryPoints: [entry], outfile, bundle: entry.startsWith('tests/'), platform: 'node', format: 'esm', target: 'node22', sourcemap: true })
}
console.log('Built server, web app, DSH plugin, standalone clients and test suites.')
