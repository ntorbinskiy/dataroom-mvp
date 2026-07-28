import { TableSkeleton } from '@/components/feedback/TableSkeleton'
import { ErrorState } from '@/components/feedback/ErrorState'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ShareTopBar } from '@/features/share/ShareTopBar'
import { SharedFolderView } from '@/features/share/SharedFolderView'
import { SharedFileView } from '@/features/share/SharedFileView'
import { useSharePage } from '@/features/share/use-share-page'

function ShareShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <ShareTopBar />
      <main className="mx-auto max-w-5xl px-6 py-5">{children}</main>
    </div>
  )
}

export default function SharePage() {
  const page = useSharePage()

  if (page.isError) {
    return (
      <ShareShell>
        <ErrorState message="Could not load this link." onRetry={page.retry} />
      </ShareShell>
    )
  }

  if (page.isLoading) {
    return (
      <ShareShell>
        <TableSkeleton />
      </ShareShell>
    )
  }

  if (page.unavailable || page.content === null) {
    return (
      <ShareShell>
        <EmptyState
          stamp="Link withdrawn"
          description="This link is no longer available. Ask whoever sent it for a new one."
        />
      </ShareShell>
    )
  }

  if (page.content.kind === 'file') return <SharedFileView content={page.content} />
  return <SharedFolderView content={page.content} />
}
