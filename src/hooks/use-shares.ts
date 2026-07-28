import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useShares } from '@/app/share-context'
import type { NodeId } from '@/core/types'

export function useShare(nodeId: NodeId | null) {
  const shares = useShares()
  return useQuery({
    queryKey: ['share', nodeId],
    queryFn: () => (nodeId === null ? Promise.resolve(null) : shares.getShare(nodeId)),
    enabled: nodeId !== null,
  })
}

function useInvalidateShare() {
  const queryClient = useQueryClient()
  return async (nodeId: NodeId) => {
    await queryClient.invalidateQueries({ queryKey: ['share', nodeId] })
  }
}

export function useCreateShare() {
  const shares = useShares()
  const invalidate = useInvalidateShare()
  return useMutation({
    mutationFn: (input: { nodeId: NodeId }) => shares.createShare(input.nodeId),
    onSuccess: (_share, input) => invalidate(input.nodeId),
  })
}

export function useRevokeShare() {
  const shares = useShares()
  const invalidate = useInvalidateShare()
  return useMutation({
    mutationFn: (input: { nodeId: NodeId }) => shares.revokeShare(input.nodeId),
    onSuccess: (_result, input) => invalidate(input.nodeId),
  })
}

export function useSharedView(token: string, nodeId: NodeId | null) {
  const shares = useShares()
  return useQuery({
    queryKey: ['shared-view', token, nodeId],
    queryFn: () => shares.getSharedView(token, nodeId),
  })
}

export function useSharedFileBlob(token: string, fileId: NodeId | null) {
  const shares = useShares()
  return useQuery({
    queryKey: ['shared-blob', token, fileId],
    queryFn: () => (fileId === null ? Promise.resolve(null) : shares.getSharedFileBlob(token, fileId)),
    enabled: fileId !== null,
  })
}
