import { useState } from 'react'
import { toast } from 'sonner'
import { useCreateShare, useRevokeShare, useShare } from '@/hooks/use-shares'
import type { DataroomNode } from '@/core/types'
import { buildShareUrl } from '@/features/share/share-url'
import type { ShareFlow } from '@/features/shared/flows.port'

/** Owner-side share dialog state, used by both the folder and the file screen. */
export function useShareFlow(): ShareFlow<DataroomNode> {
  const [target, setTarget] = useState<DataroomNode | null>(null)
  const share = useShare(target?.id ?? null)
  const createShare = useCreateShare()
  const revokeShare = useRevokeShare()

  const url =
    share.data === undefined || share.data === null
      ? null
      : buildShareUrl(window.location.origin, share.data.token)

  return {
    target,
    url,
    isLoading: target !== null && share.isPending,
    pending: createShare.isPending || revokeShare.isPending,
    show: (node) => setTarget(node),
    close: () => setTarget(null),
    create: () => {
      if (target === null) return
      createShare.mutate(
        { nodeId: target.id },
        { onError: () => toast.error('Could not create the link') },
      )
    },
    revoke: () => {
      if (target === null) return
      revokeShare.mutate(
        { nodeId: target.id },
        {
          onSuccess: () => toast.success('Link revoked'),
          onError: () => toast.error('Could not revoke the link'),
        },
      )
    },
    copy: () => {
      if (url === null) return
      navigator.clipboard.writeText(url).then(
        () => toast.success('Link copied'),
        () => toast.error('Could not copy. Select the link and copy it manually.'),
      )
    },
  }
}
