import type { GalleryEntry } from './catalog-types'
import { primitiveEntries } from './fixtures/primitives'
import { fieldEntries } from './fixtures/fields'
import { contentEntries } from './fixtures/content'
import { dataEntries } from './fixtures/data'
import { flowEntries } from './fixtures/flows'
import { helpEntries } from './fixtures/help'
import { layoutEntries } from './fixtures/layouts'

export type { GalleryEntry, GalleryInteraction } from './catalog-types'

/** Every original shared rendering export maps to an exercised live fixture. */
export const entries: readonly GalleryEntry[] = Object.freeze([
  ...primitiveEntries,
  ...fieldEntries,
  ...contentEntries,
  ...dataEntries,
  ...flowEntries,
  ...helpEntries,
  ...layoutEntries,
])

const ids = new Set<string>()
for (const entry of entries) {
  if (ids.has(entry.id)) throw new Error(`Duplicate gallery entry: ${entry.id}`)
  if (!entry.source.length || !entry.exports.length) throw new Error(`Incomplete gallery coverage: ${entry.id}`)
  ids.add(entry.id)
}
