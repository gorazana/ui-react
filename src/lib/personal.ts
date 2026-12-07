import type { ShellView } from '../types/generated'

/**
 * Whether the shell's actor has personal state (pins, settings, table
 * preferences) the browser may write. Core sends the actor id "" for a
 * support session (ADR-23 R59.9): such a shell shows the defaults read-only
 * and never posts a personal write.
 */
export function hasPersonalState(shell: Pick<ShellView, 'actor'> | null | undefined): boolean {
  const id = String(shell?.actor?.id ?? '').trim()
  return id !== '' && id !== '0'
}
