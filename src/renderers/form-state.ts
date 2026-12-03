import { useCallback, useLayoutEffect, useMemo, useReducer, useRef } from 'react'
import { useConfirm } from '../components/ConfirmDialog'
import { discardChangesQuestion, useUnsavedChanges } from '../lib/unsavedChanges'
import { bindingKey, fieldAccess, readBinding, sameBinding } from './bindings'
import { useRenderer } from './context'
import type { ActionControl, ActionInvocation, BindingValue, FieldDescription, RendererDocument } from './types'

interface Draft { field: FieldDescription; value: unknown }

function writable(document: RendererDocument, field: FieldDescription, inputModel: string) {
  const access = fieldAccess(document, field.id)
  return field.input?.model === inputModel && access.visible && access.writable
}

/** One draft per mounted form and response identity. Inputs are literal bindings;
 * output-only fields and absent confidential values never enter a command. */
export function useFormState(inputModel: string, fields: FieldDescription[], guardUnsaved: boolean) {
  const { session, registry, document, snapshot } = useRenderer()
  const confirm = useConfirm()
  const [, redraw] = useReducer(count => count + 1, 0)
  const identity = document?.response.controls.context
  const state = useMemo(() => ({
    drafts: new Map<string, Draft>(), uploads: new Set<string>(), submitting: false, epoch: 0,
  }), [session, inputModel, identity?.scope, identity?.instance, identity?.generation, document?.schema.ref.id, document?.schema.ref.version])
  const mounted = useRef(false)
  const ownVisit = useRef(false)
  useLayoutEffect(() => {
    mounted.current = true
    let previous = session.getSnapshot().document
    const prune = () => {
      const current = session.getSnapshot().document
      for (const [key, item] of state.drafts) {
        const confidentialReplacement = current !== previous && registry.metadata(item.field.type).secret
        if (!current || confidentialReplacement || !writable(current, item.field, inputModel)) state.drafts.delete(key)
      }
      previous = current
    }
    const unsubscribe = session.subscribe(prune)
    prune()
    return () => {
      mounted.current = false
      unsubscribe()
      state.drafts.clear()
      state.uploads.clear()
    }
  }, [session, registry, inputModel, state])

  const reset = useCallback(() => {
    state.drafts.clear()
    state.epoch++
    if (mounted.current) redraw()
  }, [state])
  const sourceValue = (current: RendererDocument, field: FieldDescription) => {
    if (registry.metadata(field.type).secret) return undefined
    const inputValue = field.input ? readBinding(current, field.input) : undefined
    return inputValue === undefined && field.value ? readBinding(current, field.value) : inputValue
  }
  const getValue = (field: FieldDescription) => {
    if (!document || !fieldAccess(document, field.id).visible) return undefined
    const entry = field.input && writable(document, field, inputModel) && state.drafts.get(bindingKey(field.input))
    return entry ? entry.value : sourceValue(document, field)
  }
  const setValue = (field: FieldDescription, value: unknown) => {
    const current = session.getSnapshot().document
    if (!mounted.current || !current || !field.input || !writable(current, field, inputModel)) return
    const key = bindingKey(field.input)
    const baseline = sourceValue(current, field)
    if (Object.is(value, baseline) || (baseline === undefined && value === '') ||
        (typeof value === 'object' && JSON.stringify(value) === JSON.stringify(baseline))) state.drafts.delete(key)
    else state.drafts.set(key, { field, value })
    redraw()
  }
  const setUploadBusy = useCallback((id: string, busy: boolean) => {
    const changed = busy ? !state.uploads.has(id) : state.uploads.has(id)
    if (busy) state.uploads.add(id)
    else state.uploads.delete(id)
    if (changed && mounted.current) redraw()
  }, [state])
  const error = (field: FieldDescription) => field.input && document && fieldAccess(document, field.id).visible
    ? document.response.fieldErrors.filter(item => sameBinding(item.input, field.input!)).map(item => item.message).join(' ') || undefined : undefined
  const firstError = fields.find(field => Boolean(error(field)) && document && writable(document, field, inputModel))
  const dirty = state.drafts.size > 0 || state.uploads.size > 0
  const busy = state.submitting || state.uploads.size > 0 || snapshot.pending.includes('action')
  useUnsavedChanges(guardUnsaved && dirty, undefined, { onDiscard: reset, bypass: ownVisit })
  useLayoutEffect(() => session.setGuard(async () => {
    if (!guardUnsaved || (!state.drafts.size && !state.uploads.size)) return true
    const discarded = await confirm(discardChangesQuestion())
    if (discarded) reset()
    return discarded
  }), [session, state, guardUnsaved, confirm, reset])

  async function submit(action: ActionControl, invocation: ActionInvocation = {}, options: { preserveDraft?: boolean } = {}): Promise<boolean> {
    const current = session.getSnapshot().document
    if (!current || state.submitting || state.uploads.size || session.getSnapshot().pending.includes('action')) return false
    state.submitting = true
    redraw()
    try {
      const values: BindingValue[] = []
      const included = new Set<string>()
      for (const field of fields) {
        if (!field.input || !writable(current, field, inputModel)) continue
        const key = bindingKey(field.input)
        if (included.has(key)) continue
        included.add(key)
        const draft = state.drafts.get(key)
        const value = draft ? draft.value : sourceValue(current, field)
        if (value !== undefined) values.push({ binding: field.input, value })
      }
      // Inertia dispatches before synchronously when a host starts its command.
      // Keep the guard armed for unrelated visits throughout the network wait.
      ownVisit.current = true
      let request: ReturnType<typeof session.execute>
      try { request = session.execute(action, { ...invocation, input: { model: inputModel, values } }) }
      finally { ownVisit.current = false }
      const result = await request
      if (!result || result.kind === 'download' || (result.kind === 'response' && session.getSnapshot().document?.response.fieldErrors.length)) return false
      if (options.preserveDraft) {
        for (const [key, entry] of state.drafts) if (registry.metadata(entry.field.type).secret) state.drafts.delete(key)
        state.epoch++
      } else reset()
      return true
    } finally {
      state.submitting = false
      if (mounted.current) redraw()
    }
  }
  return { inputModel, getValue, setValue, setUploadBusy, error, firstError, dirty, busy, submitting: state.submitting, epoch: state.epoch, reset, submit }
}

export type FormState = ReturnType<typeof useFormState>
