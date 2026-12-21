import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { build } from 'esbuild'

const revision = 'eb79ea775ff7f099145a2731c4468dc756337fbf'
const folder = 'node_modules/.liquid-glass'
const output = '../cv/assets/ui'
const archive = `${folder}/${revision}.tgz`
const cached = existsSync(archive)
let bytes
if (cached) {
  bytes = readFileSync(archive)
} else {
  const response = await fetch(`https://codeload.github.com/bilalgursen/liquid-glass/tar.gz/${revision}`)
  if (!response.ok) throw new Error(`Liquid Glass download failed: HTTP ${response.status}`)
  bytes = Buffer.from(await response.arrayBuffer())
}
const hash = createHash('sha256').update(bytes).digest('hex')
if (hash !== '484b781c0a6f428d036579f3876d6edf6c8c0c6b68293612f4640966a46f9111') {
  throw new Error(`Invalid Liquid Glass archive. Check ${archive} before rebuilding.`)
}
if (!cached) {
  mkdirSync(folder, { recursive: true })
  writeFileSync(archive, bytes)
}
execFileSync('tar', [
  '-xzf', '-', '--strip-components=1', '-C', folder,
  `liquid-glass-${revision}/src/components/liquid-glass`, `liquid-glass-${revision}/LICENSE`
], { input: bytes })
// Let esbuild omit unused re-exports, including the demo's page-transition shaders.
writeFileSync(`${folder}/package.json`, '{"sideEffects":false}')

await build({
  entryPoints: ['portfolio.jsx'],
  alias: { '@': resolve(folder, 'src') },
  jsx: 'automatic',
  bundle: true,
  minify: true,
  legalComments: 'none',
  banner: { js: '/*! Third-party licenses: controls.LICENSE.txt */' },
  outfile: `${output}/controls.js`
})

const notices = {
  [`https://github.com/bilalgursen/liquid-glass/tree/${revision}`]: folder,
  'React, React DOM, Scheduler': 'node_modules/react',
  '@ui-sdk/react, @ui-sdk/core': 'node_modules/@ui-sdk/core',
  'Tailwind CSS': 'node_modules/tailwindcss'
}
writeFileSync(`${output}/controls.LICENSE.txt`, Object.entries(notices)
  .map(([name, path]) => `${name}\n\n${readFileSync(`${path}/LICENSE`, 'utf8').trim()}\n`)
  .join('\n'))
