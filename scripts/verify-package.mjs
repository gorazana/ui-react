import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, rm, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'

const directory = await mkdtemp(join(tmpdir(), 'gorazana-kit-consumer-'))
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
function run(command, args, cwd = process.cwd()) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', shell: false })
  if (result.status !== 0) {
    process.stderr.write(result.stdout ?? '')
    process.stderr.write(result.stderr ?? '')
    throw new Error(`${command} ${args.join(' ')} failed (${result.status})`)
  }
  return result.stdout
}
try {
  // npm 10 can print prepare output even with --json and --ignore-scripts.
  // Keep lifecycle output out of the machine-readable pack manifest.
  const packed = JSON.parse(run(npm, ['pack', '--json', '--ignore-scripts', '--foreground-scripts=false', '--pack-destination', directory]))[0]
  const paths = packed.files.map(file => file.path)
  for (const path of ['dist/index.js', 'dist/index.d.ts', 'dist/ui-react.css', 'dist/brand/identity/mark.svg', 'dist/locales/en.json', 'dist/locales/fr.json']) assert.ok(paths.includes(path), `Package asset missing: ${path}`)
  assert.ok(!paths.some(path => path.includes('node_modules') || path.startsWith('gallery/') || path.includes('.test.')), 'Runtime package excludes tests and gallery')
  assert.deepEqual(paths.filter(path => path.endsWith('.go')), [], 'The npm artifact must not introduce Go packages beneath scoped node_modules')
  await writeFile(join(directory, 'package.json'), JSON.stringify({ private: true, type: 'module', dependencies: { '@gorazana/ui-react': `file:${join(directory, packed.filename)}`, react: '19.3.1', 'react-dom': '19.3.1', '@inertiajs/react': '3.11.0' }, devDependencies: { '@types/react': '19.2.0', '@types/react-dom': '19.2.0', typescript: '5.9.3' } }))
  run(npm, ['install', '--ignore-scripts', '--no-audit', '--no-fund'], directory)
  await writeFile(join(directory, 'consumer.tsx'), `import { Button, Field, DataTable, WorkspaceLayout, PublicLayout, type DataTableColumn } from '@gorazana/ui-react'\nimport '@gorazana/ui-react/styles.css'\nconst columns: DataTableColumn<{id:string; name:string}>[] = [{key:'name', label:'Name', render:row => row.name}]\nexport const fixture = <><Button label="Save"/><Field id="name" name="name" label="Name"/><DataTable id="people" name="People" columns={columns} rows={[{id:'one',name:'Nora'}]}/></>\nexport const layouts = [WorkspaceLayout, PublicLayout]\n`)
  await writeFile(join(directory, 'tsconfig.json'), JSON.stringify({ compilerOptions: { target: 'ES2020', lib: ['ES2020', 'DOM', 'DOM.Iterable'], module: 'ESNext', moduleResolution: 'Bundler', jsx: 'react-jsx', strict: true, skipLibCheck: false, noEmit: true }, include: ['consumer.tsx'] }))
  run(process.execPath, [join(directory, 'node_modules/typescript/bin/tsc'), '--noEmit'], directory)
  await writeFile(join(directory, 'consumer.mjs'), `import { createElement } from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import { Button, Field } from '@gorazana/ui-react'; const html=renderToStaticMarkup(createElement('div',null,createElement(Button,{label:'Save'}),createElement(Field,{id:'name',name:'name',label:'Name'}))); if(!html.includes('Save')||!html.includes('name="name"')||html.includes('style='))throw new Error('Packed native controls failed SSR'); console.log('Packed controls render without application aliases');\n`)
  run(process.execPath, ['consumer.mjs'], directory)
  await mkdir('test-results', { recursive: true })
  await writeFile('test-results/package-verification.json', JSON.stringify({ result: 'pass', package: packed.name, version: packed.version, files: packed.entryCount, bytes: packed.size, unpackedBytes: packed.unpackedSize, checks: ['standalone packed consumer', 'ES2020 strict declarations', 'runtime SSR', 'CSS and identity/locale assets', 'no Go source in npm artifact', 'no source-checkout aliases'] }, null, 2) + '\n')
  console.log(`PASS: packed ${packed.name}@${packed.version}, ${packed.entryCount} files, ${packed.size} bytes; strict ES2020 consumer and SSR`)
} finally {
  await rm(directory, { recursive: true, force: true })
}
