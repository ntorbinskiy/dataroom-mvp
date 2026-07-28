import type { DataroomNode, FileNode, FolderNode } from '@/core/types'

/**
 * Row plumbing shared by the Supabase adapters. `blob_key` is optional because
 * the anonymous share payload strips it: a visitor downloads through
 * `share_file`, never by blob key.
 */
export interface NodeRow {
  id: string
  dataroom_id: string
  parent_id: string | null
  type: string
  name: string
  size?: number | null
  blob_key?: string | null
  created_at: string
  updated_at: string
}

// Postgres rejects non-uuid strings in uuid columns with a syntax error, while
// the other adapters simply find nothing. Guard lookups so unknown ids of any
// shape behave the same across adapters: not found -> null.
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value)
}

export function toNode(row: NodeRow): DataroomNode {
  const base = {
    id: row.id,
    dataroomId: row.dataroom_id,
    parentId: row.parent_id,
    name: row.name,
    createdAt: Date.parse(row.created_at),
    updatedAt: Date.parse(row.updated_at),
  }
  if (row.type === 'folder') {
    const folder: FolderNode = { ...base, type: 'folder' }
    return folder
  }
  const file: FileNode = {
    ...base,
    type: 'file',
    mimeType: 'application/pdf',
    size: row.size ?? 0,
    blobKey: row.blob_key ?? '',
  }
  return file
}
