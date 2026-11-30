import { useId, type ReactNode } from 'react'
import { Panel, PanelHeader, RecordMeta } from '../../src/components'
import type { GalleryEntry } from '../catalog-types'

export function Specimen({ title, children, description }: { title: string; children: ReactNode; description?: string }) {
  const id = useId()
  return <Panel aria-labelledby={id}>
    <PanelHeader title={title} titleId={id} description={description} />
    <div className="gallery-stack">{children}</div>
  </Panel>
}

export function FixtureState({ children }: { children: ReactNode }) {
  return <RecordMeta live>{children}</RecordMeta>
}

export function componentEntry(
  id: string,
  label: string,
  source: string | readonly string[],
  exported: readonly string[],
  render: GalleryEntry['render'],
  options: Pick<GalleryEntry, 'description' | 'states' | 'interactions'> = {},
): GalleryEntry {
  return {
    id, label,
    source: (typeof source === 'string' ? [source] : source).map(path => `resources/js/components/${path}`),
    exports: exported, render, ...options,
  }
}

export interface ExamplePerson {
  id: string
  name: string
  email: string
  team: string
  status: string
  seats: number
}

export const people: ExamplePerson[] = [
  { id: 'nora', name: 'Nora Patel', email: 'nora@example.test', team: 'Operations', status: 'active', seats: 12 },
  { id: 'ravi', name: 'Ravi Chen', email: 'ravi@example.test', team: 'Design', status: 'pending', seats: 8 },
  { id: 'elena', name: 'Elena Brooks', email: 'elena@example.test', team: 'Operations', status: 'active', seats: 24 },
  { id: 'sam', name: 'Sam Morgan', email: 'sam@example.test', team: 'Support', status: 'suspended', seats: 4 },
]

export const fixtureMark = new URL('../../src/brand/identity/mark.svg', import.meta.url).href
