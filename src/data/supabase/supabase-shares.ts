import type { SupabaseClient } from '@supabase/supabase-js'
import { compareSiblings } from '@/core/ordering'
import { createShareToken } from '@/core/share.port'
import type { Share, ShareRepository, SharedView } from '@/core/share.port'
import type { DataroomNode } from '@/core/types'
import { isUuid, toNode } from './rows'
import type { NodeRow } from './rows'

interface ShareRow {
  token: string
  node_id: string
  created_at: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isNodeRow(value: unknown): value is NodeRow {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.dataroom_id === 'string' &&
    (typeof value.parent_id === 'string' || value.parent_id === null) &&
    typeof value.type === 'string' &&
    typeof value.name === 'string' &&
    typeof value.created_at === 'string' &&
    typeof value.updated_at === 'string' &&
    (typeof value.size === 'number' || value.size === null || value.size === undefined)
  )
}

function toNodes(value: unknown): DataroomNode[] {
  if (!Array.isArray(value)) return []
  const nodes: DataroomNode[] = []
  for (const item of value) {
    if (isNodeRow(item)) nodes.push(toNode(item))
  }
  return nodes
}

function toSharedView(value: unknown): SharedView | null {
  if (!isRecord(value)) return null
  if (!isNodeRow(value.root) || !isNodeRow(value.node)) return null
  return {
    root: toNode(value.root),
    node: toNode(value.node),
    path: toNodes(value.path),
    // ordering is the client's job here, same as in the other adapters
    children: toNodes(value.children).sort(compareSiblings),
  }
}

function toShare(row: ShareRow): Share {
  return { token: row.token, nodeId: row.node_id, createdAt: Date.parse(row.created_at) }
}

/**
 * @param client signed-in client, for the owner's create/read/revoke
 * @param anonClient session-free client, for everything a visitor touches
 */
export function createSupabaseShares(
  client: SupabaseClient,
  anonClient: SupabaseClient,
): ShareRepository {
  function fail(context: string, message: string): never {
    throw new Error(`${context}: ${message}`)
  }

  return {
    async getShare(nodeId) {
      if (!isUuid(nodeId)) return null
      const { data, error } = await client
        .from('shares')
        .select('*')
        .eq('node_id', nodeId)
        .maybeSingle()
      if (error !== null) fail('shares.select', error.message)
      const row: ShareRow | null = data
      return row === null ? null : toShare(row)
    },

    async createShare(nodeId) {
      const existing = await this.getShare(nodeId)
      if (existing !== null) return existing
      const { data, error } = await client
        .from('shares')
        .insert({ token: createShareToken(), node_id: nodeId })
        .select('*')
        .single()
      if (error !== null) fail('shares.insert', error.message)
      const row: ShareRow = data
      return toShare(row)
    },

    async revokeShare(nodeId) {
      if (!isUuid(nodeId)) return
      const { error } = await client.from('shares').delete().eq('node_id', nodeId)
      if (error !== null) fail('shares.delete', error.message)
    },

    async getSharedView(token, nodeId) {
      if (nodeId !== null && !isUuid(nodeId)) return null
      const { data, error } = await anonClient.rpc('share_view', {
        p_token: token,
        p_node_id: nodeId,
      })
      if (error !== null) fail('share_view', error.message)
      const payload: unknown = data
      return toSharedView(payload)
    },

    async getSharedFileBlob(token, fileId) {
      if (!isUuid(fileId)) return null
      const { data, error } = await anonClient.rpc('share_file', {
        p_token: token,
        p_node_id: fileId,
      })
      if (error !== null) fail('share_file', error.message)
      const path: unknown = data
      if (typeof path !== 'string' || path === '') return null

      const download = await anonClient.storage.from('pdfs').download(path)
      if (download.error !== null) {
        if (download.error.message.toLowerCase().includes('not found')) return null
        fail('storage.download', download.error.message)
      }
      return download.data
    },
  }
}
