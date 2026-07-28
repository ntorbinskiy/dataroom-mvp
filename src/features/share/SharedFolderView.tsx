import { Breadcrumbs } from '@/features/folder/Breadcrumbs'
import { NodeTable } from '@/features/folder/NodeTable'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ShareTopBar } from '@/features/share/ShareTopBar'
import type { SharedFolderPort } from '@/features/share/share.port'

export function SharedFolderView({ content }: { content: SharedFolderPort }) {
  return (
    <div className="min-h-dvh">
      <ShareTopBar />
      <main className="mx-auto max-w-5xl px-6 py-5">
        <Breadcrumbs crumbs={content.crumbs} />
        <div className="mt-1.5 mb-4">
          <h1 className="font-display text-2xl font-semibold">{content.title}</h1>
          <p className="mt-1 font-mono text-xs text-muted-foreground">{content.summary}</p>
        </div>

        {content.nodes.length === 0 ? (
          <EmptyState stamp="Nothing filed here" description="This folder is empty." />
        ) : (
          <NodeTable nodes={content.nodes} onOpen={content.openNode} />
        )}
      </main>
    </div>
  )
}
