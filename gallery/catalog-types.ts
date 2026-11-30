import type { ComponentType } from 'react'

export interface GalleryInteraction {
  id: string
  label: string
  /** A deterministic control for browser acceptance checks. */
  selector?: string
  /** Controls to activate first when this case starts in a fresh document. */
  setup?: readonly string[]
}

/** The reviewed source census and the live gallery share one catalog. */
export interface GalleryEntry {
  id: string
  label: string
  source: readonly string[]
  exports: readonly string[]
  render: ComponentType
  description?: string
  states?: readonly string[]
  interactions?: readonly GalleryInteraction[]
  /** Full layouts own their document landmarks and root/body presentation. */
  fullPage?: boolean
}
