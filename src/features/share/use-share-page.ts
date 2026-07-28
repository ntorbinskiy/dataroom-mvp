import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useSharedFileBlob, useSharedView } from '@/hooks/use-shares'
import { formatBytes, formatCount } from '@/core/format'
import { isFileNode, isFolderNode } from '@/core/types'
import type { DataroomNode } from '@/core/types'
import type { SharedView } from '@/core/share.port'
import type { Crumb } from '@/features/folder/crumbs'
import { shareRoute } from '@/features/share/share-url'
import type { SharedContent, ShareViewPort } from '@/features/share/share.port'

function buildShareCrumbs(token: string, path: DataroomNode[]): Crumb[] {
  return path.map((node, index) => ({
    id: node.id,
    name: node.name,
    // the first crumb is the share root, which lives at the bare token route
    to: index === path.length - 1 ? null : shareRoute(token, index === 0 ? null : node.id),
  }))
}

function summarize(children: DataroomNode[]): string {
  const folders = children.filter(isFolderNode).length
  const files = children.filter(isFileNode)
  const size = files.reduce((sum, file) => sum + file.size, 0)
  return `${formatCount(folders, 'folder')} · ${formatCount(files.length, 'file')} · ${formatBytes(size)}`
}

export function useSharePage(): ShareViewPort {
  const params = useParams()
  const navigate = useNavigate()
  const token = params.token ?? ''
  const nodeId = params.nodeId ?? null

  const shared = useSharedView(token, nodeId)
  const view: SharedView | null = shared.data ?? null
  const file = view !== null && isFileNode(view.node) ? view.node : null

  const blob = useSharedFileBlob(token, file?.id ?? null)
  const [objectUrl, setObjectUrl] = useState<string | null>(null)

  useEffect(() => {
    if (blob.data === undefined || blob.data === null) {
      setObjectUrl(null)
      return
    }
    const url = URL.createObjectURL(blob.data)
    setObjectUrl(url)
    return () => {
      URL.revokeObjectURL(url)
      setObjectUrl(null)
    }
  }, [blob.data])

  function buildContent(): SharedContent | null {
    if (view === null) return null
    const crumbs = buildShareCrumbs(token, view.path)

    if (file !== null) {
      const parent = view.path.at(-2)
      return {
        kind: 'file',
        file,
        crumbs,
        sizeLabel: formatBytes(file.size),
        objectUrl,
        blobMissing: blob.data === null,
        isLoading: blob.isPending,
        backTo:
          parent === undefined
            ? null
            : shareRoute(token, parent.id === view.root.id ? null : parent.id),
      }
    }

    return {
      kind: 'folder',
      title: view.node.name,
      crumbs,
      summary: summarize(view.children),
      nodes: view.children,
      openNode: (node) => {
        void navigate(shareRoute(token, node.id))
      },
    }
  }

  return {
    isLoading: shared.isPending,
    unavailable: shared.data === null,
    isError: shared.isError,
    retry: () => {
      void shared.refetch()
    },
    content: buildContent(),
  }
}
