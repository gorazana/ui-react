import { expect, it } from 'vitest'
import { hasPersonalState } from './personal'

it('gives personal state only to a shell actor with a non-zero id (ADR-23 R59.9)', () => {
  expect(hasPersonalState({ actor: { id: '7', name: 'Ada', email: '', initials: 'A' } })).toBe(true)
  for (const id of ['', '0', ' ']) expect(hasPersonalState({ actor: { id, name: 'Operator', email: '', initials: 'O' } })).toBe(false)
  expect(hasPersonalState({ actor: { id: 0 as unknown as string, name: 'Operator', email: '', initials: 'O' } })).toBe(false)
  expect(hasPersonalState({ actor: undefined })).toBe(false)
  expect(hasPersonalState(null)).toBe(false)
})
