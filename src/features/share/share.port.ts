import type { DataroomNode, FileNode } from '@/core/types'
import type { Crumb } from '@/features/folder/crumbs'

export interface SharedFolderPort {
  kind: 'folder'
  title: string
  crumbs: Crumb[]
  /** "2 folders · 3 files · 341 MB" */
  summary: string
  nodes: DataroomNode[]
  openNode: (node: DataroomNode) => void
}

export interface SharedFilePort {
  kind: 'file'
  file: FileNode
  crumbs: Crumb[]
  /** display-ready size, e.g. "2.4 MB" */
  sizeLabel: string
  objectUrl: string | null
  blobMissing: boolean
  isLoading: boolean
  /** route of the enclosing folder inside the share, null when the file is the share root */
  backTo: string | null
}

export type SharedContent = SharedFolderPort | SharedFilePort

export interface ShareViewPort {
  isLoading: boolean
  /** unknown, revoked, or out-of-subtree link */
  unavailable: boolean
  isError: boolean
  retry: () => void
  content: SharedContent | null
}

export interface ShareViewProps {
  page: ShareViewPort
}
