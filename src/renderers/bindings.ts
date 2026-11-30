import type { Binding, FieldAccess, RendererDocument, RendererSchema } from './types'

const own = (value: object, key: string) => Object.prototype.hasOwnProperty.call(value, key)
export function record(value: unknown, label = 'model'): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error(`Expected ${label} object`)
  return value as Record<string, unknown>
}

/** Bindings are literal Go JSON property names, never JavaScript paths. */
export function readModel(schema: RendererSchema, data: unknown, model: string): unknown {
  const slots = (schema.modelSlots ?? []).filter(slot => slot.model === model)
  if (slots.length !== 1) throw new Error(`Unbound or ambiguous model: ${model}`)
  const slot = slots[0]
  const root = record(data, 'response data')
  if (!own(root, slot.slot)) throw new Error(`Missing model slot: ${slot.slot}`)
  const value = root[slot.slot]
  if (slot.cardinality === 'many') {
    // Go's nil slice is a valid empty collection in the concrete contract.
    if (value === null) return []
    if (!Array.isArray(value)) throw new Error(`Expected collection: ${model}`)
    value.forEach(item => record(item, model))
  } else record(value, model)
  return value
}

export function readBinding(document: RendererDocument, binding: Binding, row?: { model: string; value: unknown }): unknown {
  const model = row?.model === binding.model ? row.value : readModel(document.schema, document.response.data, binding.model)
  const object = record(model, binding.model)
  // Safe echoed values may intentionally omit confidential inputs.
  return own(object, binding.property) ? object[binding.property] : undefined
}

export function bindingKey(binding: Binding): string { return JSON.stringify([binding.model, binding.property]) }
export function sameBinding(one: Binding, other: Binding): boolean { return one.model === other.model && one.property === other.property }

export function fieldAccess(document: RendererDocument, id: string): FieldAccess {
  const matches = document.response.controls.fields.filter(access => access.field === id)
  if (matches.length > 1) throw new Error(`Duplicate field control: ${id}`)
  return matches[0] ?? { field: id, visible: false, writable: false, required: false }
}

export function rowKey(document: RendererDocument, model: string, value: unknown): string {
  const key = document.schema.page.recordKey
  if (!key || key.model !== model) throw new Error('List requires its declared record key')
  const result = readBinding(document, key, { model, value })
  if (typeof result !== 'string' || !result) throw new Error('Record key must be a nonempty string')
  return result
}

export function safeLocalURL(value: string): string {
  if (!value.startsWith('/') || value.startsWith('//') || /[\\\r\n]/u.test(value)) throw new Error('UI actions require a local route')
  const url = new URL(value, 'https://ui.invalid')
  if (url.origin !== 'https://ui.invalid') throw new Error('UI actions require a local route')
  return value
}
