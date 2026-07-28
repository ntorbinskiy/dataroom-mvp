import { createShareToken } from '@/core/share.port'
import type { Share, ShareRepository, SharedView } from '@/core/share.port'
import type { DataroomRepository } from '@/core/repository.port'
import { isFileNode } from '@/core/types'
import type { NodeId } from '@/core/types'

/** The only thing a local share adapter has to persist. */
export interface ShareStore {
  getByToken(token: string): Promise<Share | null>
  getByNode(nodeId: NodeId): Promise<Share | null>
  put(share: Share): Promise<void>
  deleteByNode(nodeId: NodeId): Promise<void>
}

export function createMemoryShareStore(): ShareStore {
  const byToken = new Map<string, Share>()
  return {
    async getByToken(token) {
      return byToken.get(token) ?? null
    },
    async getByNode(nodeId) {
      return [...byToken.values()].find((share) => share.nodeId === nodeId) ?? null
    },
    async put(share) {
      byToken.set(share.token, share)
    },
    async deleteByNode(nodeId) {
      for (const [token, share] of byToken) {
        if (share.nodeId === nodeId) byToken.delete(token)
      }
    },
  }
}

/**
 * Share access for the browser-local adapters. There is no privilege boundary
 * here (the visitor already owns the database), so containment is derived from
 * the repository's own path lookup rather than enforced by a server.
 */
export function createLocalShares(
  repository: DataroomRepository,
  store: ShareStore,
): ShareRepository {
  return {
    async getShare(nodeId) {
      return store.getByNode(nodeId)
    },

    async createShare(nodeId) {
      const existing = await store.getByNode(nodeId)
      if (existing !== null) return existing
      const node = await repository.getNode(nodeId)
      if (node === null) throw new Error('Item not found')
      const share: Share = { token: createShareToken(), nodeId, createdAt: Date.now() }
      await store.put(share)
      return share
    },

    async revokeShare(nodeId) {
      await store.deleteByNode(nodeId)
    },

    async getSharedView(token, nodeId) {
      const share = await store.getByToken(token)
      if (share === null) return null
      const root = await repository.getNode(share.nodeId)
      if (root === null) return null

      const fullPath = await repository.getPath(nodeId ?? root.id)
      const rootIndex = fullPath.findIndex((ancestor) => ancestor.id === root.id)
      // the requested node sits outside the shared subtree; indistinguishable
      // from an unknown token on purpose
      if (rootIndex === -1) return null

      const path = fullPath.slice(rootIndex)
      const node = path.at(-1)
      if (node === undefined) return null

      const view: SharedView = {
        root,
        node,
        path,
        children: isFileNode(node)
          ? []
          : await repository.listChildren(node.dataroomId, node.id),
      }
      return view
    },

    async getSharedFileBlob(token, fileId) {
      const view = await this.getSharedView(token, fileId)
      if (view === null || !isFileNode(view.node)) return null
      return repository.getFileBlob(view.node.blobKey)
    },
  }
}
