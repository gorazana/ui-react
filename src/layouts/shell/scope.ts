import type { ShellView } from '../../types/generated'

/** Local lifetime key from an accepted page; never sent as server authority. */
export function shellScope(shell: ShellView | null | undefined, session: string | undefined): string {
  return JSON.stringify([shell?.realm ?? '', shell?.tenant?.id ?? '', shell?.actor?.id ?? '', session ?? ''])
}
