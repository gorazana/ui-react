import assert from 'node:assert/strict'
import test from 'node:test'
import { assertKitResolution } from './resolution.mjs'

const commit = '721d35bad219275f3689dadbcb191befec805d87'

test('accepts npm canonical Git and pnpm archive identities for the same published revision', () => {
  // npm 11.19.1 records this SSH form for a declared git+https GitHub dependency.
  for (const resolved of [
    `git+ssh://git@github.com/gorazana/ui-react.git#${commit}`,
    `git+https://github.com/gorazana/ui-react.git#${commit}`,
    `https://codeload.github.com/gorazana/ui-react/tar.gz/${commit}`,
  ]) assert.doesNotThrow(() => assertKitResolution(resolved, commit))
})

test('rejects a different origin, repository, revision or mutable reference', () => {
  for (const resolved of [
    `git+ssh://git@github.com.example/gorazana/ui-react.git#${commit}`,
    `git+ssh://git@github.com/another/ui-react.git#${commit}`,
    `git+https://github.com/gorazana/ui-react.git#${'0'.repeat(40)}`,
    'git+https://github.com/gorazana/ui-react.git#main',
    `https://codeload.github.com/gorazana/other/tar.gz/${commit}`,
    `https://codeload.github.com/gorazana/ui-react/tar.gz/${commit.slice(0, 12)}`,
    `git+https://github.com/gorazana/ui-react.git?ref=main#${commit}`,
    `git+file:///gorazana/ui-react.git#${commit}`,
  ]) assert.throws(() => assertKitResolution(resolved, commit), resolved)
})
