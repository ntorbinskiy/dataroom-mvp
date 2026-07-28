import type { NodeId } from '@/core/types'

/** Route a visitor lands on. `nodeId === null` is the root of the share. */
export function shareRoute(token: string, nodeId: NodeId | null): string {
  return nodeId === null ? `/s/${token}` : `/s/${token}/n/${nodeId}`
}

export function buildShareUrl(origin: string, token: string): string {
  return `${origin}${shareRoute(token, null)}`
}
