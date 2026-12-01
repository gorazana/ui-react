import assert from 'node:assert/strict'

export function assertKitResolution(resolved, commit) {
  assert.match(commit, /^[a-f0-9]{40}$/)
  const url = new URL(resolved)
  assert.equal(url.search, '', 'The locked kit must not have query overrides')
  assert.ok(!url.port && !url.password, 'The locked kit must use the public default endpoint')
  if (['git+https:', 'git+ssh:'].includes(url.protocol)) {
    // npm records GitHub HTTPS dependencies using its canonical SSH URL.
    assert.ok(!url.username || (url.protocol === 'git+ssh:' && url.username === 'git'), 'Unexpected Git user')
    assert.equal(url.hostname, 'github.com', 'The locked kit must use the selected Git host')
    assert.equal(url.pathname, '/gorazana/ui-react.git', 'The locked kit must use the selected repository')
    assert.equal(url.hash, `#${commit}`, 'The locked kit must use the full immutable revision')
    return
  }
  assert.equal(url.protocol, 'https:', 'The locked archive must use HTTPS')
  assert.equal(url.hostname, 'codeload.github.com', 'The locked archive must use GitHub codeload')
  assert.ok(!url.username && !url.hash, 'The locked archive must not override its identity')
  assert.equal(url.pathname, `/gorazana/ui-react/tar.gz/${commit}`, 'The locked archive must use the selected repository and full revision')
}
