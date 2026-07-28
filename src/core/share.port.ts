import type { DataroomNode, NodeId } from './types'

/**
 * A capability token bound to one node. Whoever holds it may read that node and
 * everything below it, and nothing else. One active share per node.
 */
export interface Share {
  token: string
  nodeId: NodeId
  createdAt: number
}

/** Everything a visitor's screen needs, resolved in one call. */
export interface SharedView {
  /** the node the link was issued for */
  root: DataroomNode
  /** the node being looked at; equals root at the top of the link */
  node: DataroomNode
  /** root .. node inclusive; never reaches above root */
  path: DataroomNode[]
  /** direct children of node; empty for a file */
  children: DataroomNode[]
}

export interface ShareRepository {
  /** owner side, requires a session */
  getShare(nodeId: NodeId): Promise<Share | null>
  createShare(nodeId: NodeId): Promise<Share>
  revokeShare(nodeId: NodeId): Promise<void>

  /**
   * Visitor side, anonymous. The token is re-validated on every call; a node
   * outside its subtree resolves to null exactly like an unknown token.
   * `nodeId === null` means the root of the share.
   */
  getSharedView(token: string, nodeId: NodeId | null): Promise<SharedView | null>
  getSharedFileBlob(token: string, fileId: NodeId): Promise<Blob | null>
}

/** 122 bits of entropy, url-safe, no separators to mangle on copy/paste. */
export function createShareToken(): string {
  return crypto.randomUUID().replaceAll('-', '')
}
