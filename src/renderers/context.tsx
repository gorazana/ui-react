import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react'
import type { RendererSession } from './runtime'
import type { Message } from './types'

const Context = createContext<RendererSession | null>(null)
export function RendererProvider({ session, children }: { session: RendererSession; children: ReactNode }) {
  return <Context.Provider value={session}>{children}</Context.Provider>
}
export function useRenderer() {
  const session = useContext(Context)
  if (!session) throw new Error('A described renderer requires RendererProvider')
  const snapshot = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot)
  const { registry, host } = session.runtime
  const translate = (message: Message) => host.translate?.(message) ?? message.key
  return { session, runtime: session.runtime, registry, host, snapshot, document: snapshot.document, translate }
}
